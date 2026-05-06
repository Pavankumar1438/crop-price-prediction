import { Layout } from "@/components/layout";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useGetMarketSummary, useGetTrendingCrops, useGetMonthlyTrends, useListPredictions } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, Minus, Activity, History, ArrowUpRight, ArrowDownRight, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetMarketSummary();
  const { data: trendingCrops, isLoading: loadingTrending } = useGetTrendingCrops();
  const { data: monthlyTrends, isLoading: loadingTrends } = useGetMonthlyTrends({ query: { queryKey: ["/api/market/trends"] } });
  const { data: recentPredictions, isLoading: loadingPredictions } = useListPredictions({ limit: 5 }, { query: { queryKey: ["/api/predictions", { limit: 5 }] } });

  const formatCurrency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);

  // Group monthly trends by month for the chart
  const processTrendsData = () => {
    if (!monthlyTrends) return [];
    
    // Group by month
    const grouped = monthlyTrends.reduce((acc, curr) => {
      const key = `${curr.month}-${curr.year}`;
      if (!acc[key]) {
        acc[key] = { name: curr.month, year: curr.year };
      }
      acc[key][curr.cropName] = curr.avgPrice;
      return acc;
    }, {} as Record<string, any>);

    return Object.values(grouped).sort((a, b) => {
      // simple sort approximation
      return a.year === b.year ? 0 : a.year - b.year; 
    });
  };

  const chartData = processTrendsData();

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Market Dashboard</h1>
            <p className="text-muted-foreground mt-1">Overview of agricultural commodity prices and trends</p>
          </div>
          <div className="flex items-center gap-2 text-sm bg-muted/50 px-3 py-1.5 rounded-md border">
            <Activity className="w-4 h-4 text-primary" />
            <span>Market Data Live</span>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard 
            title="Total Commodities Tracked" 
            value={loadingSummary ? null : summary?.totalCrops.toString()} 
            icon={<Layers className="w-4 h-4 text-muted-foreground" />} 
          />
          <StatCard 
            title="Data Points Analyzed" 
            value={loadingSummary ? null : summary?.totalRecords.toLocaleString()} 
            icon={<DatabaseIcon className="w-4 h-4 text-muted-foreground" />} 
          />
          <StatCard 
            title="Average Market Move" 
            value={loadingSummary ? null : `${summary?.avgPriceChange > 0 ? '+' : ''}${summary?.avgPriceChange.toFixed(2)}%`} 
            icon={summary?.avgPriceChange > 0 ? <TrendingUp className="w-4 h-4 text-emerald-500" /> : <TrendingDown className="w-4 h-4 text-red-500" />} 
            trend={summary?.avgPriceChange > 0 ? "positive" : "negative"}
          />
          <StatCard 
            title="AI Predictions Run" 
            value={loadingSummary ? null : summary?.recentPredictions.toString()} 
            icon={<Activity className="w-4 h-4 text-muted-foreground" />} 
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Main Chart */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Commodity Price Trends</CardTitle>
              <CardDescription>Average monthly prices for top commodities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px] w-full">
                {loadingTrends ? (
                  <Skeleton className="w-full h-full rounded-md" />
                ) : chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value}`} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                        itemStyle={{ color: 'hsl(var(--foreground))' }}
                      />
                      {Object.keys(chartData[0] || {}).filter(k => k !== 'name' && k !== 'year').slice(0, 5).map((key, i) => (
                        <Line 
                          key={key} 
                          type="monotone" 
                          dataKey={key} 
                          stroke={`hsl(var(--chart-${(i % 5) + 1}))`} 
                          strokeWidth={2} 
                          dot={false}
                          activeDot={{ r: 6 }}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground bg-muted/20 rounded-md border border-dashed">
                    No trend data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Trending Crops Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Trending Movers
              </CardTitle>
              <CardDescription>Top price changes this week</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingTrending ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : trendingCrops && trendingCrops.length > 0 ? (
                <div className="space-y-4">
                  {trendingCrops.slice(0, 6).map((crop) => (
                    <div key={crop.cropId} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
                      <div>
                        <div className="font-medium text-sm">{crop.cropName}</div>
                        <div className="text-xs text-muted-foreground">{crop.category}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-sm">{formatCurrency(crop.currentPrice)}</div>
                        <div className={`text-xs flex items-center justify-end font-medium ${
                          crop.trend === 'rising' ? 'text-emerald-500' : 
                          crop.trend === 'falling' ? 'text-red-500' : 'text-muted-foreground'
                        }`}>
                          {crop.trend === 'rising' && <ArrowUpRight className="w-3 h-3 mr-1" />}
                          {crop.trend === 'falling' && <ArrowDownRight className="w-3 h-3 mr-1" />}
                          {crop.trend === 'stable' && <Minus className="w-3 h-3 mr-1" />}
                          {Math.abs(crop.changePercent).toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">No trending data available</div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Predictions History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              Recent Predictions
            </CardTitle>
            <CardDescription>Latest forecasts generated by the network</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingPredictions ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : recentPredictions && recentPredictions.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Commodity</TableHead>
                      <TableHead>Region</TableHead>
                      <TableHead>Forecast Price</TableHead>
                      <TableHead>Trend</TableHead>
                      <TableHead className="text-right">Confidence</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentPredictions.map((pred) => (
                      <TableRow key={pred.id}>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(pred.createdAt), 'MMM d, yyyy HH:mm')}
                        </TableCell>
                        <TableCell className="font-medium">{pred.cropName}</TableCell>
                        <TableCell>{pred.state}</TableCell>
                        <TableCell className="font-bold">{formatCurrency(pred.predictedPrice)}</TableCell>
                        <TableCell>
                          <Badge variant={
                            pred.trend === 'rising' ? 'default' : 
                            pred.trend === 'falling' ? 'destructive' : 'secondary'
                          } className={
                            pred.trend === 'rising' ? 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-emerald-500/20' : 
                            pred.trend === 'falling' ? 'bg-red-500/10 text-red-600 hover:bg-red-500/20 border-red-500/20' : ''
                          }>
                            {pred.trend.charAt(0).toUpperCase() + pred.trend.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary rounded-full" 
                                style={{ width: `${pred.confidenceScore}%` }}
                              />
                            </div>
                            <span className="text-sm text-muted-foreground w-9">{pred.confidenceScore}%</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground border rounded-lg bg-muted/10 border-dashed">
                No recent predictions found
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function StatCard({ title, value, icon, trend }: { title: string, value: string | null, icon: React.ReactNode, trend?: "positive" | "negative" | "neutral" }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            {value ? (
              <p className={`text-3xl font-bold tracking-tight ${
                trend === 'positive' ? 'text-emerald-500' : 
                trend === 'negative' ? 'text-red-500' : ''
              }`}>
                {value}
              </p>
            ) : (
              <Skeleton className="h-9 w-24" />
            )}
          </div>
          <div className="p-2 bg-muted rounded-md">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DatabaseIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M3 5V19A9 3 0 0 0 21 19V5" />
      <path d="M3 12A9 3 0 0 0 21 12" />
    </svg>
  );
}