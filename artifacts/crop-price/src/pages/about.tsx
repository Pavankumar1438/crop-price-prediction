import { Layout } from "@/components/layout";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BrainCircuit, Database, LineChart, Server } from "lucide-react";

export default function About() {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-4xl font-bold mb-6">About AgriPredict</h1>
          <p className="text-xl text-muted-foreground mb-12">
            AgriPredict is a sophisticated market intelligence platform designed specifically for the agricultural sector. 
            We combine historical data analysis with advanced machine learning to provide accurate price forecasts for major crops.
          </p>

          <div className="grid md:grid-cols-2 gap-6 mb-12">
            <Card>
              <CardHeader>
                <Database className="w-8 h-8 text-primary mb-2" />
                <CardTitle>Data Sources</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">
                  Our system ingests massive amounts of historical pricing data from wholesale markets (mandis) across the country. 
                  We track min, max, and modal prices to establish accurate baseline trends.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <BrainCircuit className="w-8 h-8 text-primary mb-2" />
                <CardTitle>AI Methodology</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">
                  We utilize ensemble machine learning models including Random Forest Regressors and Gradient Boosting 
                  to identify seasonal patterns and predict future price movements with high confidence.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <LineChart className="w-8 h-8 text-primary mb-2" />
                <CardTitle>Trend Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">
                  Beyond point predictions, our system calculates trend trajectories (rising, falling, stable) and 
                  provides upper and lower confidence bounds to help you manage risk effectively.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <Server className="w-8 h-8 text-primary mb-2" />
                <CardTitle>System Architecture</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">
                  Built on a modern stack with a robust API layer, AgriPredict offers sub-second response times 
                  and a responsive, Bloomberg-terminal-inspired interface for serious traders.
                </p>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}