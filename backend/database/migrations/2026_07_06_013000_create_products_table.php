<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('products')) {
            Schema::create('products', function (Blueprint $table) {
                $table->id();
                $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
                $table->foreignId('supplier_id')->constrained('suppliers')->restrictOnDelete();
                $table->string('kode_barang', 30)->unique();
                $table->string('nama_barang', 150);
                $table->text('deskripsi')->nullable();
                $table->decimal('harga', 15, 2)->default(0);
                $table->integer('stok')->default(0);
                $table->integer('stok_minimum')->default(0);
                $table->string('satuan', 30);
                $table->string('barcode', 100)->unique();
                $table->string('status', 20)->default('aktif');
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
