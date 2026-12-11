<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Category;
use App\Models\Supplier;
use App\Models\StockMovement;

class DashboardController extends Controller
{
    public function index()
    {
        $totalProducts = Product::count();

        $totalCategories = Category::count();

        $totalSuppliers = Supplier::count();

        $totalStock = (int) Product::sum('stok');

        $lowStock = Product::where('stok', '>', 0)
            ->whereColumn('stok', '<=', 'stok_minimum')
            ->count();

        $outOfStock = Product::where('stok', '<=', 0)->count();

        $stockInToday = (int) StockMovement::where('type', 'masuk')
            ->whereDate('tanggal', now()->toDateString())
            ->sum('jumlah');

        $stockOutToday = (int) StockMovement::where('type', 'keluar')
            ->whereDate('tanggal', now()->toDateString())
            ->sum('jumlah');

        $recentActivities = StockMovement::with([
            'product',
            'user',
        ])
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->take(5)
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Data dashboard berhasil diambil.',
            'data' => [
                'total_products' => $totalProducts,
                'total_categories' => $totalCategories,
                'total_suppliers' => $totalSuppliers,
                'total_stock' => $totalStock,
                'low_stock' => $lowStock,
                'out_of_stock' => $outOfStock,
                'stock_in_today' => $stockInToday,
                'stock_out_today' => $stockOutToday,
                'recent_activities' => $recentActivities,
            ],
        ]);
    }
}