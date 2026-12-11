<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    /**
     * Menampilkan semua produk.
     */
    public function index()
    {
        $products = Product::with(['category', 'supplier'])->get();

        return response()->json([
            'success' => true,
            'message' => 'Data produk berhasil diambil.',
            'data' => $products
        ], 200);
    }

    /**
     * Menampilkan detail produk berdasarkan ID.
     */
    public function show($id)
    {
        $product = Product::with(['category', 'supplier'])->find($id);

        if (!$product) {
            return response()->json([
                'success' => false,
                'message' => 'Produk tidak ditemukan.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Detail produk berhasil diambil.',
            'data' => $product
        ], 200);
    }

    /**
     * Menambahkan produk baru.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'category_id'   => 'required|exists:categories,id',
            'supplier_id'   => 'required|exists:suppliers,id',
            'kode_barang'   => 'required|string|max:30|unique:products,kode_barang',
            'nama_barang'   => 'required|string|max:150',
            'deskripsi'     => 'nullable|string',
            'harga'         => 'required|numeric|min:0',
            'stok'          => 'required|integer|min:0',
            'stok_minimum'  => 'required|integer|min:0',
            'satuan'        => 'required|string|max:30',
            'barcode'       => 'required|string|max:100|unique:products,barcode',
            'status'        => 'required|in:aktif,nonaktif',
        ]);

        $product = Product::create($validated);
        $product->load(['category', 'supplier']);

        return response()->json([
            'success' => true,
            'message' => 'Produk berhasil ditambahkan.',
            'data' => $product
        ], 201);
    }

    /**
     * Mengubah data produk.
     */
    public function update(Request $request, $id)
    {
        $product = Product::find($id);

        if (!$product) {
            return response()->json([
                'success' => false,
                'message' => 'Produk tidak ditemukan.'
            ], 404);
        }

        $validated = $request->validate([
            'category_id'   => 'required|exists:categories,id',
            'supplier_id'   => 'required|exists:suppliers,id',
            'kode_barang'   => 'required|string|max:30|unique:products,kode_barang,' . $product->id,
            'nama_barang'   => 'required|string|max:150',
            'deskripsi'     => 'nullable|string',
            'harga'         => 'required|numeric|min:0',
            'stok'          => 'sometimes|integer|min:0',
            'stok_minimum'  => 'required|integer|min:0',
            'satuan'        => 'required|string|max:30',
            'barcode'       => 'required|string|max:100|unique:products,barcode,' . $product->id,
            'status'        => 'required|in:aktif,nonaktif',
        ]);

        $product->update($validated);
        $product->load(['category', 'supplier']);

        return response()->json([
            'success' => true,
            'message' => 'Produk berhasil diperbarui.',
            'data' => $product
        ], 200);
    }

    /**
     * Menghapus produk.
     */
    public function destroy($id)
    {
        $product = Product::find($id);

        if (!$product) {
            return response()->json([
                'success' => false,
                'message' => 'Produk tidak ditemukan.'
            ], 404);
        }

        if ($product->stockMovements()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Produk tidak dapat dihapus karena sudah memiliki riwayat transaksi stok.'
            ], 400);
        }

        $product->delete();

        return response()->json([
            'success' => true,
            'message' => 'Produk berhasil dihapus.'
        ], 200);
    }
}