import { useState } from 'react';
import { Heart, ShoppingBag, Star, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { addReview, formatDateShort, formatINR } from '../../lib/firestoreService';
import type { Product, Review } from '../../lib/types';
import { SafeImage } from '../ui/SafeImage';

interface ProductModalProps {
  product: Product | null;
  reviews: Review[];
  isWishlisted: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, qty: number) => void;
  onToggleWishlist: (product: Product) => void;
  onReviewAdded: (review: Review) => void;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

export function ProductModal({
  product,
  reviews,
  isWishlisted,
  onClose,
  onAddToCart,
  onToggleWishlist,
  onReviewAdded,
  onRequireAuth,
  onToast,
}: ProductModalProps) {
  const { user, profile } = useAuth();
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!product) return null;

  const productReviews = reviews.filter((r) => r.productId === product.id);
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (comment.trim().length < 3) {
      onToast('Please write at least a short sentence for your review.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await addReview({
        productId: product.id,
        productTitle: product.title,
        sellerId: product.sellerId,
        authorId: user.uid,
        authorName: profile?.displayName || user.displayName || 'Verified Shopper',
        rating,
        comment: comment.trim(),
      });
      onReviewAdded(created);
      setComment('');
      setRating(5);
      onToast('Thank you — your review is live.');
    } catch {
      onToast('Could not submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="bv-scroll relative max-h-[92vh] w-full max-w-4xl overflow-y-auto border border-[#EFDCE4] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close product details"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 cursor-pointer items-center justify-center bg-white/90 text-[#2B2B2B] transition-colors hover:bg-[#FFF0F6]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left gallery column */}
          <div className="flex flex-col justify-between bg-[#FFF7FA] p-6 md:p-8">
            <div className="overflow-hidden border border-[#F2E0E8] bg-white">
              <SafeImage
                src={product.image}
                alt={product.title}
                fallbackLabel={product.title}
                className="aspect-square w-full object-cover"
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#66585E]">
              <span>Sold by {product.sellerName}</span>
              <span aria-hidden="true">·</span>
              <span>Quality checked</span>
              <span aria-hidden="true">·</span>
              <span>Fast dispatch</span>
            </div>
          </div>

          {/* Right contiguous purchase module */}
          <div className="flex flex-col justify-between p-6 md:p-8">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-[#66585E]">
                <span className="uppercase">{product.category}</span>
                {product.shadeOrSize && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{product.shadeOrSize}</span>
                  </>
                )}
              </div>

              <h2 className="mt-2 font-display text-2xl font-semibold leading-snug text-[#2B2B2B] md:text-3xl">
                {product.title}
              </h2>

              <div className="mt-3 flex items-center gap-3 text-sm text-[#66585E]">
                <span className="inline-flex items-center gap-1 font-medium text-[#2B2B2B] tabular-nums">
                  <Star className="h-4 w-4 fill-[#E6A100] text-[#E6A100]" />
                  {(product.rating ?? 4.8).toFixed(1)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {(product.reviewCount ?? productReviews.length).toLocaleString('en-IN')} reviews
                </span>
                <span aria-hidden="true">·</span>
                <span className={product.stock > 0 ? 'text-emerald-700' : 'text-red-700'}>
                  {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                </span>
              </div>

              <div className="mt-5 flex items-baseline gap-3 border-y border-[#F2E0E8] py-4">
                <span className="font-mono text-2xl font-semibold text-[#2B2B2B] tabular-nums">
                  {formatINR(product.price)}
                </span>
                {product.mrp > product.price && (
                  <>
                    <span className="font-mono text-sm text-[#8B7B82] line-through tabular-nums">
                      {formatINR(product.mrp)}
                    </span>
                    <span className="text-xs font-semibold text-[#D41B5B] tabular-nums">
                      {discountPct}% off
                    </span>
                  </>
                )}
              </div>

              <p className="mt-5 text-sm leading-relaxed text-[#52454B]">{product.description}</p>

              {/* Quantity and primary CTA */}
              <div className="mt-6 flex items-center gap-3">
                <div className="flex items-center border border-[#E2CCD5]">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex h-11 w-10 cursor-pointer items-center justify-center text-lg text-[#2B2B2B] hover:bg-[#FFF0F6]"
                  >
                    −
                  </button>
                  <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    className="flex h-11 w-10 cursor-pointer items-center justify-center text-lg text-[#2B2B2B] hover:bg-[#FFF0F6]"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => {
                    onAddToCart(product, qty);
                    onClose();
                  }}
                  className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 bg-[#D41B5B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#B8164E] disabled:opacity-50"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to Bag
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product)}
                  aria-label="Toggle wishlist"
                  className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center border transition-colors ${
                    isWishlisted
                      ? 'border-[#D41B5B] bg-[#FFF0F6] text-[#D41B5B]'
                      : 'border-[#E2CCD5] text-[#66585E] hover:border-[#D41B5B] hover:text-[#D41B5B]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-[#D41B5B]' : ''}`} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews section */}
        <div className="border-t border-[#F2E0E8] bg-[#FFFAFC] p-6 md:p-8">
          <h3 className="font-display text-xl font-semibold text-[#2B2B2B]">
            Customer Reviews ({productReviews.length})
          </h3>

          <form onSubmit={handleReviewSubmit} className="mt-4 grid gap-3 border-b border-[#EFDCE4] pb-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-[#66585E]">Your rating:</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="cursor-pointer p-0.5"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`h-4 w-4 ${
                        star <= rating ? 'fill-[#E6A100] text-[#E6A100]' : 'text-[#D4C3CA]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={600}
                placeholder={user ? 'Share your experience with this formula...' : 'Sign in to post a review...'}
                className="flex-1 border border-[#E2CCD5] bg-white px-3.5 py-2.5 text-sm text-[#2B2B2B] outline-none focus:border-[#D41B5B]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="cursor-pointer whitespace-nowrap bg-[#2B2B2B] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#D41B5B] disabled:opacity-60"
              >
                {submitting ? 'Posting...' : user ? 'Post Review' : 'Sign In to Review'}
              </button>
            </div>
          </form>

          {productReviews.length === 0 ? (
            <p className="mt-5 text-sm text-[#66585E]">No reviews yet. Be the first to share your notes.</p>
          ) : (
            <div className="mt-5 divide-y divide-[#EFDCE4]">
              {productReviews.map((rev) => (
                <div key={rev.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-semibold text-[#2B2B2B]">{rev.authorName}</span>
                      <span aria-hidden="true" className="text-[#B8A5AD]">·</span>
                      <span className="font-mono text-xs text-[#66585E] tabular-nums">{rev.rating}/5</span>
                    </div>
                    <span className="text-xs text-[#8B7B82]">{formatDateShort(rev.createdAt)}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#52454B]">{rev.comment}</p>
                  {rev.sellerReply && (
                    <div className="mt-2.5 bg-[#FFF0F6] px-3.5 py-2 text-xs text-[#5E283F]">
                      <span className="font-semibold">Seller reply: </span>
                      {rev.sellerReply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
