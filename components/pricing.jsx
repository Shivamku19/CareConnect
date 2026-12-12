import React from "react";
import { Card, CardContent } from "./ui/card";
import { PricingTable } from "@clerk/nextjs";

const Pricing = () => {
  return (
    <Card className="border-teal-200 dark:border-teal-900/30 shadow-lg bg-gradient-to-b from-teal-50/70 to-transparent dark:from-teal-950/30 dark:to-transparent">
      <CardContent className="p-6 md:p-8">
        <PricingTable
          appearance={{
            variables: {
              fontSize: "1.1rem",
            },
          }}
          checkoutProps={{
            appearance: {
              elements: {
                drawerRoot: {
                  zIndex: 200,
                },
              },
            },
          }}
        />
      </CardContent>
    </Card>
  );
};

export default Pricing;