import { useState } from "react";
import { Layout } from "@/components/layout";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { useListCrops, useListStates, useCreatePrediction } from "@workspace/api-client-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { BrainCircuit, TrendingUp, TrendingDown, AlertCircle, Loader2, Info, FileDown } from "lucide-react";
import { exportPredictionPdf } from "@/lib/export-pdf";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

export default function Prediction() {
  const [selectedCrop, setSelectedCrop] = useState<string>("");
  const [selectedState, setSelectedState] = useState<string>("");
  const [months, setMonths] = useState<string>("6");
  const [error, setError] = useState<string | null>(null);

  const { data: crops, isLoading: loadingCrops } = useListCrops();
  const { data: states, isLoading: loadingStates } = useListStates();
  
  const predictMutation = useCreatePrediction();

  const handlePredict = () => {
    setError(null);
    if (!selectedCrop || !selectedState) {
      setError("Please select both a crop and a state.");
      return;
    }

    const monthsNum = parseInt(months, 10);
    if (isNaN(monthsNum) || monthsNum < 1 || monthsNum > 24) {
      setError("Forecast period must be between 1 and 24 months.");
      return;
    }

    predictMutation.mutate({
      data: {
        cropId: parseInt(selectedCrop, 10),
        state: selectedState,
        forecastMonths: monthsNum
      }
    });
  };

  const formatCurrency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);

  const handleExportPdf = () => {
    if (!predictMutation.data) return;
    const result = predictMutation.data;
    exportPredictionPdf({
      cropName: result.crop.name,
      cropUnit: result.crop.unit,
      state: result.state,
      currentPrice: result.currentPrice,
      trend: result.trend,
      trendPercentage: result.trendPercentage,
      confidenceScore: result.confidenceScore,
      algorithm: result.algorithm,
      accuracy: result.accuracy,
      forecastMonths: result.predictedPrices.length,
      predictedPrices: result.predictedPrices,
      historicalPrices: result.historicalPrices,
    });
  };

  // Combine historical and predicted data for the chart
  const getChartData = () => {
    if (!predictMutation.data) return [];
    
    const result = predictMutation.data;
    const combined = [];
    
    // Sort and add historical
    const sortedHistorical = [...result.historicalPrices].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return monthNames.indexOf(a.month) - monthNames.indexOf(b.month);
    });
    
    sortedHistorical.forEach(record => {
      combined.push({
        name: `${record.month} ${record.year}`,
        actual: record.modalPrice,
        predicted: null,
        lowerBound: null,
        upperBound: null,
        range: null
      });
    });
    
    // Add connection point if possible (last historical to first predicted)
    if (sortedHistorical.length > 0 && result.predictedPrices.length > 0) {
      const lastHist = sortedHistorical[sortedHistorical.length - 1];
      const firstPred = result.predictedPrices[0];
      
      // Modifying the last historical point to connect lines if we want a continuous look
      // But keeping it separate is often clearer for predictions
    }
    
    // Add predicted
    result.predictedPrices.forEach(record => {
      combined.push({
        name: `${record.month} ${record.year}`,
        actual: null,
        predicted: record.predictedPrice,
        lowerBound: record.lowerBound,
        upperBound: record.upperBound,
        range: [record.lowerBound, record.upperBound] // For Area chart
      });
    });
    
    return combined;
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">AI Price Prediction</h1>
          <p className="text-muted-foreground mt-1">Generate accurate market forecasts based on historical patterns</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Configuration Panel */}
          <Card className="lg:col-span-1 h-fit shadow-md">
            <CardHeader className="bg-muted/30 border-b">
              <CardTitle className="flex items-center gap-2 text-lg">
                <BrainCircuit className="w-5 h-5 text-primary" />
                Forecast Configuration
              </CardTitle>
              <CardDescription>Select parameters for the prediction model</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              {error && (
                <div className="p-3 text-sm text-red-600 bg-red-500/10 border border-red-500/20 rounded-md flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="crop" className="text-sm font-semibold">Commodity</Label>
                {loadingCrops ? (
                  <Skeleton className="h-10 w-full" />
                ) : (
                  <Select value={selectedCrop} onValueChange={setSelectedCrop}>
                    <SelectTrigger id="crop" data-testid="select-crop">
                      <SelectValue placeholder="Select a crop..." />
                    </SelectTrigger>
                    <SelectContent>
                      {crops?.map(crop => (
                        <SelectItem key={crop.id} value={crop.id.toString()}>{crop.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="state" className="text-sm font-semibold">Region / State</Label>
                {loadingStates ? (
                  <Skeleton className="h-10 w-full" />
                ) : (
                  <Select value={selectedState} onValueChange={setSelectedState}>
                    <SelectTrigger id="state" data-testid="select-state">
                      <SelectValue placeholder="Select a state..." />
                    </SelectTrigger>
                    <SelectContent>
                      {states?.map(state => (
                        <SelectItem key={state} value={state}>{state}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="months" className="text-sm font-semibold flex justify-between">
                  <span>Forecast Horizon (Months)</span>
                  <span className="text-muted-foreground font-normal">{months}m</span>
                </Label>
                <div className="flex gap-4 items-center">
                  <Input 
                    id="months" 
                    type="range" 
                    min="1" 
                    max="24" 
                    value={months} 
                    onChange={(e) => setMonths(e.target.value)}
                    className="cursor-pointer accent-primary"
                  />
                </div>
              </div>
            </CardContent>
            <CardFooter className="bg-muted/10 border-t pt-6">
              <Button 
                onClick={handlePredict} 
                disabled={predictMutation.isPending} 
                className="w-full text-base h-12 shadow-sm"
                data-testid="btn-run-prediction"
              >
                {predictMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Running Model...
                  </>
                ) : (
                  <>
                    Generate Forecast
                    <TrendingUp className="ml-2 w-5 h-5" />
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>

          {/* Results Panel */}
          <div className="lg:col-span-2 space-y-6">
            {!predictMutation.data && !predictMutation.isPending && (
              <Card className="h-[500px] flex flex-col items-center justify-center border-dashed bg-muted/10 text-center p-8">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <BrainCircuit className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Awaiting Parameters</h3>
                <p className="text-muted-foreground max-w-sm">
                  Configure your prediction on the left panel and hit generate to see AI-driven market forecasts.
                </p>
              </Card>
            )}

            {predictMutation.isPending && (
              <Card className="h-[500px] flex flex-col items-center justify-center border bg-card">
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse"></div>
                  <Loader2 className="w-12 h-12 text-primary animate-spin relative z-10" />
                </div>
                <h3 className="text-xl font-semibold mt-6 mb-2">Processing Historical Data</h3>
                <p className="text-muted-foreground max-w-sm text-center">
                  Our models are analyzing price patterns, seasonal fluctuations, and regional variations...
                </p>
              </Card>
            )}

            {predictMutation.data && !predictMutation.isPending && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="space-y-6"
              >
                {/* Export bar */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">
                      {predictMutation.data.crop.name} — {predictMutation.data.state}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {predictMutation.data.predictedPrices.length}-month forecast · {predictMutation.data.algorithm} model
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportPdf}
                    data-testid="btn-export-pdf"
                    className="gap-2 border-primary/40 text-primary hover:bg-primary/5"
                  >
                    <FileDown className="w-4 h-4" />
                    Export PDF
                  </Button>
                </div>

                {/* Top Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card className="bg-card shadow-sm border-l-4 border-l-primary">
                    <CardContent className="p-4">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Current Price</p>
                      <p className="text-2xl font-bold">{formatCurrency(predictMutation.data.currentPrice)}</p>
                      <p className="text-xs text-muted-foreground mt-1">{predictMutation.data.crop.unit}</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-card shadow-sm">
                    <CardContent className="p-4">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Market Trend</p>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={`
                          ${predictMutation.data.trend === 'rising' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 
                            predictMutation.data.trend === 'falling' ? 'bg-red-500/10 text-red-600 border-red-500/20' : 
                            'bg-muted text-muted-foreground'}
                        `}>
                          {predictMutation.data.trend.toUpperCase()}
                        </Badge>
                        <span className={`text-sm font-bold ${
                          predictMutation.data.trend === 'rising' ? 'text-emerald-500' : 
                          predictMutation.data.trend === 'falling' ? 'text-red-500' : ''
                        }`}>
                          {predictMutation.data.trend !== 'stable' && (predictMutation.data.trend === 'rising' ? '+' : '')}
                          {predictMutation.data.trendPercentage.toFixed(1)}%
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Projected shift</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-card shadow-sm col-span-2 md:col-span-2 relative overflow-hidden">
                    <div className="absolute right-0 top-0 h-full w-24 bg-gradient-to-l from-primary/10 to-transparent pointer-events-none"></div>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-1">Model Confidence</p>
                        <div className="flex items-baseline gap-2">
                          <p className="text-2xl font-bold">{predictMutation.data.confidenceScore}%</p>
                          <span className="text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-sm font-medium">
                            {predictMutation.data.algorithm}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Based on {predictMutation.data.historicalPrices.length} data points</p>
                      </div>
                      
                      {/* Circular Progress */}
                      <div className="relative w-16 h-16 shrink-0">
                        <svg className="w-full h-full" viewBox="0 0 36 36">
                          <path
                            className="text-muted/40"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                          />
                          <path
                            className="text-primary transition-all duration-1000 ease-out"
                            strokeDasharray={`${predictMutation.data.confidenceScore}, 100`}
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                          />
                        </svg>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Main Chart */}
                <Card className="shadow-md">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-center">
                      <CardTitle className="text-lg">Price Trajectory Forecast</CardTitle>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                        <Info className="w-3 h-3" />
                        Shaded area represents 95% confidence interval
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[350px] w-full mt-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={getChartData()} margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                          <XAxis 
                            dataKey="name" 
                            stroke="hsl(var(--muted-foreground))" 
                            fontSize={12} 
                            tickLine={false} 
                            axisLine={false}
                            minTickGap={30}
                          />
                          <YAxis 
                            stroke="hsl(var(--muted-foreground))" 
                            fontSize={12} 
                            tickLine={false} 
                            axisLine={false} 
                            tickFormatter={(value) => `₹${value}`}
                            domain={['auto', 'auto']}
                          />
                          <Tooltip 
                            contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', boxShadow: 'var(--shadow-md)' }}
                            itemStyle={{ color: 'hsl(var(--foreground))', fontWeight: 500 }}
                            formatter={(value: any, name: string) => {
                              if (name === 'range') return null; // Don't show range array in tooltip
                              if (name === 'actual') return [formatCurrency(value as number), 'Historical Price'];
                              if (name === 'predicted') return [formatCurrency(value as number), 'Forecast Price'];
                              if (name === 'upperBound') return [formatCurrency(value as number), 'Upper Bound'];
                              if (name === 'lowerBound') return [formatCurrency(value as number), 'Lower Bound'];
                              return [value, name];
                            }}
                          />
                          <Legend wrapperStyle={{ paddingTop: '10px' }} />
                          
                          {/* Confidence Interval Area */}
                          <Area 
                            type="monotone" 
                            dataKey="range" 
                            stroke="none" 
                            fill="hsl(var(--primary))" 
                            fillOpacity={0.1} 
                            name="Confidence Interval"
                            isAnimationActive={true}
                          />
                          
                          {/* Historical Line */}
                          <Line 
                            type="monotone" 
                            dataKey="actual" 
                            stroke="hsl(var(--muted-foreground))" 
                            strokeWidth={2} 
                            dot={{ r: 3, fill: "hsl(var(--muted-foreground))" }}
                            activeDot={{ r: 6 }}
                            name="Historical"
                            isAnimationActive={false}
                          />
                          
                          {/* Predicted Line */}
                          <Line 
                            type="monotone" 
                            dataKey="predicted" 
                            stroke="hsl(var(--primary))" 
                            strokeWidth={3} 
                            strokeDasharray="5 5"
                            dot={{ r: 4, fill: "hsl(var(--primary))", strokeWidth: 2, stroke: "hsl(var(--background))" }}
                            activeDot={{ r: 6 }}
                            name="Forecast"
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Prediction Table */}
                <Card className="shadow-md">
                  <CardHeader>
                    <CardTitle className="text-lg">Detailed Monthly Projections</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/30">
                            <TableHead>Period</TableHead>
                            <TableHead>Forecasted Value</TableHead>
                            <TableHead className="text-muted-foreground font-normal">Lower Bound</TableHead>
                            <TableHead className="text-muted-foreground font-normal">Upper Bound</TableHead>
                            <TableHead className="text-right">MoM Variance</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {predictMutation.data.predictedPrices.map((price, idx, arr) => {
                            const prevPrice = idx === 0 ? predictMutation.data.currentPrice : arr[idx-1].predictedPrice;
                            const variance = ((price.predictedPrice - prevPrice) / prevPrice) * 100;
                            
                            return (
                              <TableRow key={`${price.month}-${price.year}`} className="hover:bg-muted/20">
                                <TableCell className="font-medium">{price.month} {price.year}</TableCell>
                                <TableCell className="font-bold text-primary">{formatCurrency(price.predictedPrice)}</TableCell>
                                <TableCell className="text-muted-foreground">{formatCurrency(price.lowerBound)}</TableCell>
                                <TableCell className="text-muted-foreground">{formatCurrency(price.upperBound)}</TableCell>
                                <TableCell className="text-right">
                                  <span className={`text-sm font-medium flex items-center justify-end gap-1 ${variance > 0 ? 'text-emerald-500' : variance < 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
                                    {variance > 0 ? <TrendingUp className="w-3 h-3" /> : variance < 0 ? <TrendingDown className="w-3 h-3" /> : null}
                                    {variance > 0 ? '+' : ''}{variance.toFixed(2)}%
                                  </span>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>

              </motion.div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}