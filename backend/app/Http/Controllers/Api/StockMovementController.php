<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StockMovementController extends Controller
{
    /**
     * Menampilkan seluruh riwayat stok.
     */
    public function index()
    {
        $movements = StockMovement::with([
            'product',
            'user',
        ])
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Data riwayat stok berhasil diambil.',
            'data' => $movements,
        ]);
    }

    /**
     * Menambahkan transaksi barang masuk / keluar.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'product_id' => 'required|exists:products,id',
            'type' => 'required|in:masuk,keluar',
            'jumlah' => 'required|integer|min:1',
            'keterangan' => 'nullable|string|max:500',
            'tanggal' => 'nullable|date',
        ]);

        DB::beginTransaction();

        try {
            $product = Product::whereKey($validated['product_id'])
                ->lockForUpdate()
                ->firstOrFail();

            if ($validated['type'] === 'masuk') {
                $product->stok += $validated['jumlah'];
            } else {
                if ($product->stok < $validated['jumlah']) {
                    DB::rollBack();

                    return response()->json([
                        'success' => false,
                        'message' => 'Stok tidak mencukupi. Stok tersedia: ' . $product->stok . '.',
                    ], 422);
                }

                $product->stok -= $validated['jumlah'];
            }

            $product->save();

            $tanggal = now();
            if (!empty($validated['tanggal'])) {
                $rawDate = (string) $validated['tanggal'];
                $tanggal = strlen($rawDate) === 10
                    ? $rawDate . ' ' . now()->format('H:i:s')
                    : $rawDate;
            }

            $movement = StockMovement::create([
                'product_id' => $product->id,
                'user_id' => $request->user()?->id,
                'type' => $validated['type'],
                'jumlah' => $validated['jumlah'],
                'keterangan' => $validated['keterangan'] ?? null,
                'tanggal' => $tanggal,
            ]);

            DB::commit();

            $movement->load(['product', 'user']);

            return response()->json([
                'success' => true,
                'message' => 'Transaksi stok berhasil.',
                'data' => $movement,
                'current_stock' => $product->stok,
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'success' => false,
                'message' => 'Gagal menyimpan transaksi stok.',
            ], 500);
        }
    }

    /**
     * Detail transaksi.
     */
    public function show($id)
    {
        $movement = StockMovement::with([
            'product',
            'user'
        ])->find($id);

        if(!$movement){

            return response()->json([
                'success'=>false,
                'message'=>'Data tidak ditemukan.'
            ],404);

        }

        return response()->json([
            'success'=>true,
            'data'=>$movement
        ]);
    }
}