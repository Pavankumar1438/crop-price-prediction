import { motion } from "framer-motion";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { LineChart, TrendingUp, ShieldCheck, Database } from "lucide-react";
import { useHealthCheck } from "@workspace/api-client-react";

export default function Home() {
  const { data: health } = useHealthCheck();

  return (
    <Layout>
      <div className="w-full">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-20 md:py-32">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-background to-background -z-10" />
          
          <div className="container mx-auto px-4 text-center max-w-4xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary mb-6 text-sm font-medium">
                <span className="relative flex h-2 w-2">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${health?.status === 'ok' ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${health?.status === 'ok' ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
                </span>
                System {health?.status === 'ok' ? 'Operational' : 'Connecting...'}
              </div>
              <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 text-foreground">
                Predict Crop Markets with <span className="text-primary">Precision</span>
              </h1>
              <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
                Empowering farmers and traders with AI-driven market intelligence. 
                Make informed decisions based on historical data and advanced forecasting algorithms.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/prediction" className="w-full sm:w-auto" data-testid="link-hero-predict">
                  <Button size="lg" className="w-full text-base h-12 px-8 shadow-lg shadow-primary/20">
                    Run Prediction
                    <TrendingUp className="ml-2 w-4 h-4" />
                  </Button>
                </Link>
                <Link href="/dashboard" className="w-full sm:w-auto" data-testid="link-hero-dashboard">
                  <Button size="lg" variant="outline" className="w-full text-base h-12 px-8">
                    View Market Dashboard
                  </Button>
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold tracking-tight mb-4">Enterprise-Grade Intelligence</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Our platform combines decades of historical agricultural data with modern machine learning to deliver actionable insights.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              <FeatureCard 
                icon={<Database className="w-6 h-6 text-primary" />}
                title="Historical Analysis"
                description="Access deep historical pricing data across multiple states and districts to understand long-term market behaviors."
                delay={0.1}
              />
              <FeatureCard 
                icon={<LineChart className="w-6 h-6 text-primary" />}
                title="Trend Forecasting"
                description="Advanced models predict future price movements with calculated confidence intervals up to 12 months ahead."
                delay={0.2}
              />
              <FeatureCard 
                icon={<ShieldCheck className="w-6 h-6 text-primary" />}
                title="Reliable Intelligence"
                description="Built for agricultural professionals who need trustworthy data to make significant financial commitments."
                delay={0.3}
              />
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}

function FeatureCard({ icon, title, description, delay }: { icon: React.ReactNode, title: string, description: string, delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay }}
      className="bg-card p-6 rounded-2xl border border-border shadow-sm"
    >
      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
        {icon}
      </div>
      <h3 className="text-xl font-semibold mb-3">{title}</h3>
      <p className="text-muted-foreground leading-relaxed">
        {description}
      </p>
    </motion.div>
  );
}