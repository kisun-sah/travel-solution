import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ProductCard from '../ProductCard';

export default function RelatedProducts({ products = [] }) {
  if (!Array.isArray(products) || products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 sm:mt-16">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Related Digital Products
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Explore more published platforms and solutions from our catalog
          </p>
        </div>

        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#3B66D4] hover:underline"
        >
          <span>View All Products</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        {products.map((product) => (
          <ProductCard key={product._id || product.slug} product={product} />
        ))}
      </div>
    </section>
  );
}
