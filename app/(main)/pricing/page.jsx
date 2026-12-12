import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import React from "react";
import { Badge } from "@/components/ui/badge";
import Pricing from "@/components/pricing";
const PricingPage = () => {
  return (
    <div className="container mx-auto px-4 mt-24">
      {/* Back to Home */}
      <div className="flex justify-start mb-2">
        <Link
          href="/"
          className="flex items-center text-muted-foreground hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Home
        </Link>
      </div>

      {/* Header */}
      <div className="max-w-full mx-auto mb-12 text-center">
        <Badge
          variant="outline"
          className="bg-teal-50 border-teal-200 text-teal-700 dark:bg-teal-900/30 dark:border-teal-700/30 dark:text-teal-400 px-4 py-1 text-sm font-medium mb-4"
        >
          Affordable Healthcare
        </Badge>

        <h1 className="text-4xl md:text-5xl font-bold gradient-title mb-4">
          Simple, Transparent Pricing
        </h1>

        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Choose the perfect consultation package that fits your healthcare
          needs with no hidden fees or long-term commitments.
        </p>
      </div>

      <Pricing />
    </div>
  );
};

export default PricingPage;
