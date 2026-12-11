<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InventoryFlowTest extends TestCase
{
    use RefreshDatabase;

    private function createMasterFixtures(): array
    {
        $user = User::create([
            'name' => 'Admin Audit',
            'email' => 'admin@inventra.com',
            'password' => 'password',
            'role' => 'admin',
        ]);

        $category = Category::create(['nama_kategori' => 'Audit Kategori']);
        $supplier = Supplier::create(['nama_supplier' => 'PT Audit Pemasok']);

        return [$user, $category, $supplier];
    }

    public function test_auth_login_me_and_logout_lifecycle(): void
    {
        $this->createMasterFixtures();

        $this->postJson('/api/login', [
            'email' => 'admin@inventra.com',
            'password' => 'wrong-password',
        ])->assertStatus(401)->assertJson(['success' => false]);

        $login = $this->postJson('/api/login', [
            'email' => 'admin@inventra.com',
            'password' => 'password',
        ])->assertStatus(200)->assertJson(['success' => true]);

        $token = $login->json('token');
        $this->assertNotEmpty($token);

        $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/me')
            ->assertStatus(200)
            ->assertJsonPath('data.email', 'admin@inventra.com');

        $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/logout')
            ->assertStatus(200)
            ->assertJson(['success' => true]);

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_stock_movement_consistency_10_to_15_to_11_and_reject_12(): void
    {
        [$user, $category, $supplier] = $this->createMasterFixtures();
        $headers = ['Authorization' => 'Bearer ' . $user->createToken('test')->plainTextToken];

        // 1. Create product with initial stock 10
        $createRes = $this->withHeaders($headers)->postJson('/api/products', [
            'category_id' => $category->id,
            'supplier_id' => $supplier->id,
            'kode_barang' => 'INV-AUDIT-001',
            'nama_barang' => 'Barang Uji Audit',
            'deskripsi' => 'Fixture uji stok',
            'harga' => 25000,
            'stok' => 10,
            'stok_minimum' => 12,
            'satuan' => 'pcs',
            'barcode' => '8999999000001',
            'status' => 'aktif',
        ])->assertStatus(201);

        $productId = $createRes->json('data.id');
        $this->assertDatabaseHas('products', ['id' => $productId, 'stok' => 10]);

        // 2. Incoming +5 => 15
        $this->withHeaders($headers)->postJson('/api/stock-movements', [
            'product_id' => $productId,
            'type' => 'masuk',
            'jumlah' => 5,
            'keterangan' => 'Restock audit +5',
            'tanggal' => '2026-12-11',
        ])->assertStatus(201)->assertJsonPath('current_stock', 15);

        $this->assertDatabaseHas('products', ['id' => $productId, 'stok' => 15]);

        // 3. Outgoing -4 => 11
        $this->withHeaders($headers)->postJson('/api/stock-movements', [
            'product_id' => $productId,
            'type' => 'keluar',
            'jumlah' => 4,
            'keterangan' => 'Penjualan audit -4',
            'tanggal' => '2026-12-11',
        ])->assertStatus(201)->assertJsonPath('current_stock', 11);

        $this->assertDatabaseHas('products', ['id' => $productId, 'stok' => 11]);

        // 4. Reject outgoing 12 (> 11), balance stays 11, no extra movement row
        $this->withHeaders($headers)->postJson('/api/stock-movements', [
            'product_id' => $productId,
            'type' => 'keluar',
            'jumlah' => 12,
            'keterangan' => 'Harus ditolak',
        ])->assertStatus(422)->assertJson(['success' => false]);

        // Reject zero and negative quantities
        $this->withHeaders($headers)->postJson('/api/stock-movements', [
            'product_id' => $productId,
            'type' => 'masuk',
            'jumlah' => 0,
        ])->assertStatus(422);

        $this->withHeaders($headers)->postJson('/api/stock-movements', [
            'product_id' => $productId,
            'type' => 'keluar',
            'jumlah' => -3,
        ])->assertStatus(422);

        $this->assertDatabaseHas('products', ['id' => $productId, 'stok' => 11]);
        $this->assertEquals(2, StockMovement::where('product_id', $productId)->count());
        $this->assertEquals(1, StockMovement::where('product_id', $productId)->where('type', 'masuk')->count());
        $this->assertEquals(1, StockMovement::where('product_id', $productId)->where('type', 'keluar')->count());
    }

    public function test_dashboard_kpi_separates_low_stock_and_out_of_stock(): void
    {
        [$user, $category, $supplier] = $this->createMasterFixtures();
        $headers = ['Authorization' => 'Bearer ' . $user->createToken('test')->plainTextToken];

        // Aman: 20 > 10
        Product::create([
            'category_id' => $category->id,
            'supplier_id' => $supplier->id,
            'kode_barang' => 'SKU-AMAN',
            'nama_barang' => 'Produk Aman',
            'harga' => 10000,
            'stok' => 20,
            'stok_minimum' => 10,
            'satuan' => 'pcs',
            'barcode' => '8990001',
            'status' => 'aktif',
        ]);

        // Menipis (exact threshold): 10 <= 10 and > 0
        Product::create([
            'category_id' => $category->id,
            'supplier_id' => $supplier->id,
            'kode_barang' => 'SKU-TIPIS',
            'nama_barang' => 'Produk Menipis',
            'harga' => 10000,
            'stok' => 10,
            'stok_minimum' => 10,
            'satuan' => 'pcs',
            'barcode' => '8990002',
            'status' => 'aktif',
        ]);

        // Habis: 0
        Product::create([
            'category_id' => $category->id,
            'supplier_id' => $supplier->id,
            'kode_barang' => 'SKU-HABIS',
            'nama_barang' => 'Produk Habis',
            'harga' => 10000,
            'stok' => 0,
            'stok_minimum' => 8,
            'satuan' => 'pcs',
            'barcode' => '8990003',
            'status' => 'aktif',
        ]);

        $this->withHeaders($headers)
            ->getJson('/api/dashboard')
            ->assertStatus(200)
            ->assertJsonPath('data.total_products', 3)
            ->assertJsonPath('data.total_stock', 30)
            ->assertJsonPath('data.low_stock', 1)
            ->assertJsonPath('data.out_of_stock', 1);
    }

    public function test_product_with_movements_cannot_be_deleted_and_edit_preserves_stock(): void
    {
        [$user, $category, $supplier] = $this->createMasterFixtures();
        $headers = ['Authorization' => 'Bearer ' . $user->createToken('test')->plainTextToken];

        $product = Product::create([
            'category_id' => $category->id,
            'supplier_id' => $supplier->id,
            'kode_barang' => 'SKU-HIST',
            'nama_barang' => 'Produk Berhistori',
            'harga' => 12000,
            'stok' => 10,
            'stok_minimum' => 5,
            'satuan' => 'pcs',
            'barcode' => '8990099',
            'status' => 'aktif',
        ]);

        $this->withHeaders($headers)->postJson('/api/stock-movements', [
            'product_id' => $product->id,
            'type' => 'masuk',
            'jumlah' => 5,
        ])->assertStatus(201);

        // Update metadata without sending stok -> stok remains 15
        $this->withHeaders($headers)->putJson("/api/products/{$product->id}", [
            'category_id' => $category->id,
            'supplier_id' => $supplier->id,
            'kode_barang' => 'SKU-HIST',
            'nama_barang' => 'Produk Berhistori Updated',
            'harga' => 15000,
            'stok_minimum' => 6,
            'satuan' => 'pcs',
            'barcode' => '8990099',
            'status' => 'aktif',
        ])->assertStatus(200)->assertJsonPath('data.stok', 15);

        // Delete rejected because movement history exists
        $this->withHeaders($headers)
            ->deleteJson("/api/products/{$product->id}")
            ->assertStatus(400)
            ->assertJson(['success' => false]);

        $this->assertDatabaseHas('products', ['id' => $product->id, 'stok' => 15]);
    }
}
