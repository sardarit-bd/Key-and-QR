import Link from "next/link";
import { notFound } from "next/navigation";
import { Sparkles, ShoppingBag, ArrowRight } from "lucide-react";
import PublicQuoteView from "@/components/public/quote/PublicQuoteView";
import { getApiBaseUrl } from "@/lib/config/api.config";
import { BRAND, getCanonicalUrl } from "@/config/brand";

const API_BASE_URL = getApiBaseUrl();

async function getPublicQuote(id) {
  try {
    const res = await fetch(`${API_BASE_URL}/quotes/public/${id}`, {
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      return null;
    }

    const data = await res.json();
    return data?.data || null;
  } catch (error) {
    console.error("Error fetching public quote for metadata/render:", error);
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const quote = await getPublicQuote(id);

  const canonical = getCanonicalUrl(`/q/${id}`);

  if (!quote) {
    return {
      title: "Inspiration",
      description: `Discover daily inspiration and uplifting messages with ${BRAND.name}.`,
      alternates: { canonical },
    };
  }

  const quoteText = quote.text || "Daily Inspiration";
  const author = quote.author && quote.author !== "InspireTag" ? quote.author : BRAND.name;
  const artworkUrl =
    quote.renderedImages?.desktop?.url ||
    quote.renderedImages?.mobile?.url ||
    (typeof quote.image === "string" ? quote.image : quote.image?.url) ||
    BRAND.logoPath;

  const cleanTitle = `"${quoteText.length > 70 ? quoteText.slice(0, 67) + "..." : quoteText}" — ${author}`;

  return {
    title: cleanTitle,
    description: `"${quoteText}" — ${author}. Receive and share daily inspirational messages with ${BRAND.name}.`,
    alternates: { canonical },
    openGraph: {
      url: canonical,
      title: cleanTitle,
      description: `Daily Inspiration from ${BRAND.name}: "${quoteText}"`,
      type: "article",
      images: [
        {
          url: artworkUrl,
          width: 1200,
          height: 630,
          alt: quoteText,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: cleanTitle,
      description: `Daily Inspiration: "${quoteText}" — ${author}`,
      images: [artworkUrl],
    },
  };
}

export default async function PublicQuotePage({ params }) {
  const { id } = await params;
  const quote = await getPublicQuote(id);

  if (!quote) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#0B0B0B] text-white flex flex-col items-center justify-between">
      {/* Top Header */}
      <header className="w-full max-w-5xl mx-auto px-6 py-4 flex items-center justify-between border-b border-white/10 z-20">
        <Link href="/" className="flex items-center hover:opacity-90 transition">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo/MyInspireTag-White-Logo.png"
            alt="MyInspireTag"
            className="h-11 sm:h-12 w-auto object-contain"
          />
        </Link>
        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#D6B98C]/45 bg-[#EFE7DC]/10 hover:bg-[#EFE7DC]/20 px-3.5 py-1.5 text-xs font-semibold text-[#F3DEC0] transition"
        >
          <ShoppingBag className="h-3.5 w-3.5 text-[#E6C79C]" />
          <span>Get Your Tag</span>
        </Link>
      </header>

      {/* Quote Display Area */}
      <section className="flex-1 w-full flex items-center justify-center p-4 sm:p-6 my-auto">
        <PublicQuoteView quote={quote} quoteId={id} />
      </section>

      {/* Footer Branding & Call to Action */}
      <footer className="w-full max-w-5xl mx-auto px-6 py-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left z-20">
        <div>
          <p className="text-xs text-white/70">
            Powered by <span className="text-[#F3DEC0] font-medium">MyInspireTag</span> — Physical NFC/QR Daily Inspiration Tags.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE7DC] hover:bg-[#F3DEC0] border border-[#D6B98C]/60 px-4 py-2 text-xs font-semibold text-[#1A1714] shadow-lg transition"
          >
            <span>Explore Tags</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </footer>
    </main>
  );
}
