<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database with idempotent demo data.
     */
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'admin@inventra.com'],
            [
                'name' => 'Admin Gudang',
                'password' => 'password',
                'role' => 'admin',
            ]
        );

        $sembako = Category::firstOrCreate(['nama_kategori' => 'Sembako']);
        $minuman = Category::firstOrCreate(['nama_kategori' => 'Minuman']);
        $kebersihan = Category::firstOrCreate(['nama_kategori' => 'Kebersihan']);
        $makanan = Category::firstOrCreate(['nama_kategori' => 'Makanan']);

        $supPangan = Supplier::firstOrCreate(
            ['nama_supplier' => 'PT Sumber Pangan'],
            ['alamat' => 'Jl. Industri Raya No. 12', 'telepon' => '021-5550101', 'email' => 'sales@sumberpangan.example']
        );
        $supNusantara = Supplier::firstOrCreate(
            ['nama_supplier' => 'PT Nusantara Jaya'],
            ['alamat' => 'Jl. Pelabuhan Baru No. 8', 'telepon' => '021-5550102', 'email' => 'order@nusantarajaya.example']
        );
        $supAroma = Supplier::firstOrCreate(
            ['nama_supplier' => 'PT Aroma Kopi'],
            ['alamat' => 'Jl. Perkebunan No. 45', 'telepon' => '022-5550103', 'email' => 'cs@aromakopi.example']
        );
        $supBersih = Supplier::firstOrCreate(
            ['nama_supplier' => 'PT Bersih Sehat'],
            ['alamat' => 'Jl. Kawasan Niaga No. 3', 'telepon' => '031-5550104', 'email' => 'info@bersihsehat.example']
        );

        $demoProducts = [
            [
                'kode_barang' => 'BRG001',
                'barcode' => '8990000000001',
                'nama_barang' => 'Beras Premium 5kg',
                'category_id' => $sembako->id,
                'supplier_id' => $supPangan->id,
                'harga' => 69500,
                'stok' => 15,
                'stok_minimum' => 10,
                'satuan' => 'sak',
                'status' => 'aktif',
                'deskripsi' => 'Beras pulen kemasan 5 kilogram',
            ],
            [
                'kode_barang' => 'BRG002',
                'barcode' => '8990000000002',
                'nama_barang' => 'Minyak Goreng 1L',
                'category_id' => $sembako->id,
                'supplier_id' => $supNusantara->id,
                'harga' => 17000,
                'stok' => 6,
                'stok_minimum' => 12,
                'satuan' => 'botol',
                'status' => 'aktif',
                'deskripsi' => 'Minyak goreng sawit kemasan 1 liter',
            ],
            [
                'kode_barang' => 'BRG003',
                'barcode' => '8990000000003',
                'nama_barang' => 'Gula Pasir 1kg',
                'category_id' => $sembako->id,
                'supplier_id' => $supPangan->id,
                'harga' => 16000,
                'stok' => 0,
                'stok_minimum' => 8,
                'satuan' => 'pack',
                'status' => 'aktif',
                'deskripsi' => 'Gula pasir putih kemasan 1 kilogram',
            ],
            [
                'kode_barang' => 'BRG004',
                'barcode' => '8990000000004',
                'nama_barang' => 'Kopi Sachet',
                'category_id' => $minuman->id,
                'supplier_id' => $supAroma->id,
                'harga' => 1500,
                'stok' => 25,
                'stok_minimum' => 15,
                'satuan' => 'pcs',
                'status' => 'aktif',
                'deskripsi' => 'Kopi instan sachet siap seduh',
            ],
            [
                'kode_barang' => 'BRG005',
                'barcode' => '8990000000005',
                'nama_barang' => 'Sabun Mandi Cair',
                'category_id' => $kebersihan->id,
                'supplier_id' => $supBersih->id,
                'harga' => 18500,
                'stok' => 10,
                'stok_minimum' => 10,
                'satuan' => 'botol',
                'status' => 'aktif',
                'deskripsi' => 'Sabun mandi cair 400ml',
            ],
        ];

        foreach ($demoProducts as $item) {
            Product::firstOrCreate(
                ['kode_barang' => $item['kode_barang']],
                $item
            );
        }
    }
}
