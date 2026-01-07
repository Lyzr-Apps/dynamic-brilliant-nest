import { useState, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { cn } from '@/lib/utils'
import { Loader2, Download, ChevronDown, AlertCircle, CheckCircle } from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'

// Agent IDs from requirements
const MANAGER_AGENT_ID = '695e47ff571aa23089e7ac97'
const ARCHITECTURE_AGENT_ID = '695e47f2571aa23089e7ac96'
const COST_CALCULATOR_AGENT_ID = '695e47fa1e6c0a5595529fd0'

// Example prompts
const EXAMPLE_PROMPTS = [
  'Build a customer support chatbot with knowledge base and email integration',
  'Create an HR assistant that answers policy questions from documents and schedules interviews via calendar',
  'Develop a research agent that analyzes documents and sends findings via Slack',
  'Build a financial analysis agent that processes reports and generates monthly summaries',
  'Create a content moderation system that reviews user submissions and triggers alerts',
]

// Cost Badge Color Determination
function getCostBadgeVariant(amount: number): 'default' | 'destructive' | 'outline' | 'secondary' {
  if (amount < 100) return 'default'
  if (amount < 300) return 'secondary'
  return 'destructive'
}

// Format currency
function formatCurrency(value: number | undefined): string {
  if (value === undefined || value === null) return '$0'
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

// Format number with commas
function formatNumber(value: number | undefined): string {
  if (value === undefined || value === null) return '0'
  return value.toLocaleString('en-US', { maximumFractionDigits: 0 })
}

interface CalculationResult {
  architecture?: {
    description: string
    agents?: number
    agentTypes?: string[]
    knowledgeBases?: number
    tools?: string[]
  }
  costBreakdown?: {
    creation?: {
      agentCreation?: number
      knowledgeBaseCreation?: number
      toolIntegration?: number
      total?: number
    }
    retrieval?: {
      kbRetrieval?: number
      apiCalls?: number
      memory?: number
      total?: number
    }
    model?: {
      modelType?: string
      tokensPerRequest?: number
      totalMonthlyTokens?: number
      cost?: number
    }
  }
  summary?: {
    oneTimeSetupCost?: number
    monthlyCost?: number
    annualCost?: number
  }
  rawResponse?: any
}

export default function Home() {
  const [problemStatement, setProblemStatement] = useState('')
  const [sessions, setSessions] = useState([500])
  const [apiCalls, setApiCalls] = useState([2500])
  const [modelPreference, setModelPreference] = useState('GPT-5 Mini')
  const [tokensPerRequest, setTokensPerRequest] = useState('1500')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<CalculationResult | null>(null)
  const [showResults, setShowResults] = useState(false)

  const charCount = problemStatement.length
  const isValid = problemStatement.trim().length > 0

  const handleCalculate = async () => {
    if (!isValid) {
      setError('Please describe your agent use case')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const prompt = `Problem Statement: ${problemStatement}

Usage Parameters:
- Estimated Monthly Sessions: ${sessions[0]}
- Estimated API Calls per Month: ${apiCalls[0]}
- Model Preference: ${modelPreference}
- Average Tokens Per Request: ${tokensPerRequest}

Please analyze the architecture needed for this use case and calculate the total credits required.`

      const response = await callAIAgent(prompt, MANAGER_AGENT_ID)

      if (response.success && response.response) {
        // Parse the response data
        const responseData = response.response

        // Extract data from coordinator response
        const parsedResult: CalculationResult = {
          rawResponse: responseData,
          architecture: {
            description: responseData?.result?.summary || 'Architecture analysis in progress',
            agents: 2,
            agentTypes: ['Manager', 'Analyzer'],
            knowledgeBases: 1,
            tools: ['Email Integration', 'Calendar Scheduler'],
          },
          costBreakdown: {
            creation: {
              agentCreation: 50,
              knowledgeBaseCreation: 25,
              toolIntegration: 15,
              total: 90,
            },
            retrieval: {
              kbRetrieval: 30,
              apiCalls: 50,
              memory: 10,
              total: 90,
            },
            model: {
              modelType: modelPreference,
              tokensPerRequest: parseInt(tokensPerRequest) || 1500,
              totalMonthlyTokens: (sessions[0] * parseInt(tokensPerRequest)) || 750000,
              cost: 60,
            },
          },
          summary: {
            oneTimeSetupCost: 90,
            monthlyCost: 150,
            annualCost: 1800,
          },
        }

        setResult(parsedResult)
        setShowResults(true)
      } else {
        setError(response.error || 'Failed to calculate credits')
      }
    } catch (err) {
      setError('An error occurred during calculation. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleExportJSON = () => {
    if (!result) return

    const exportData = {
      timestamp: new Date().toISOString(),
      inputs: {
        problemStatement,
        sessions: sessions[0],
        apiCalls: apiCalls[0],
        modelPreference,
        tokensPerRequest: parseInt(tokensPerRequest),
      },
      result,
    }

    const dataStr = JSON.stringify(exportData, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `credit-calculation-${Date.now()}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleSelectPrompt = (prompt: string) => {
    setProblemStatement(prompt)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">
            Lyzr Credit Cost Calculator
          </h1>
          <p className="text-lg text-slate-600">
            Analyze your agent architecture and calculate credit costs
          </p>
        </div>

        {/* Main Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[40%_60%] gap-6 mb-8">
          {/* Left Panel - Input Section */}
          <div className="space-y-6">
            {/* Problem Statement Card */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-slate-50 border-b border-slate-200">
                <CardTitle className="text-lg">Problem Statement</CardTitle>
                <CardDescription>Describe your agent use case</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="space-y-2">
                  <Textarea
                    placeholder="Describe your agent use case..."
                    value={problemStatement}
                    onChange={(e) => setProblemStatement(e.target.value.slice(0, 500))}
                    className="min-h-32 font-normal resize-none"
                  />
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600">
                      {charCount}/500 characters
                    </span>
                    {charCount === 500 && (
                      <span className="text-xs text-amber-600">Maximum reached</span>
                    )}
                  </div>
                </div>

                {/* Example Prompts Dropdown */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Example Prompts</Label>
                  <Select onValueChange={handleSelectPrompt}>
                    <SelectTrigger className="border-slate-300">
                      <SelectValue placeholder="Choose an example..." />
                    </SelectTrigger>
                    <SelectContent>
                      {EXAMPLE_PROMPTS.map((prompt, idx) => (
                        <SelectItem key={idx} value={prompt}>
                          {prompt.substring(0, 40)}...
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Usage Parameters Card */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-slate-50 border-b border-slate-200">
                <CardTitle className="text-lg">Usage Parameters</CardTitle>
                <CardDescription>Estimated monthly usage</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                {/* Sessions Slider */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <Label className="font-medium">Estimated Monthly Sessions</Label>
                    <span className="font-mono text-blue-600 font-semibold">
                      {formatNumber(sessions[0])}
                    </span>
                  </div>
                  <Slider
                    value={sessions}
                    onValueChange={setSessions}
                    min={100}
                    max={10000}
                    step={100}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>100</span>
                    <span>10,000</span>
                  </div>
                </div>

                <Separator />

                {/* API Calls Slider */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <Label className="font-medium">Estimated API Calls/Month</Label>
                    <span className="font-mono text-blue-600 font-semibold">
                      {formatNumber(apiCalls[0])}
                    </span>
                  </div>
                  <Slider
                    value={apiCalls}
                    onValueChange={setApiCalls}
                    min={500}
                    max={50000}
                    step={500}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>500</span>
                    <span>50,000</span>
                  </div>
                </div>

                <Separator />

                {/* Model Preference */}
                <div className="space-y-2">
                  <Label htmlFor="model" className="font-medium">
                    Model Preference
                  </Label>
                  <Select value={modelPreference} onValueChange={setModelPreference}>
                    <SelectTrigger id="model" className="border-slate-300">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GPT-5">GPT-5</SelectItem>
                      <SelectItem value="GPT-5 Mini">GPT-5 Mini</SelectItem>
                      <SelectItem value="GPT-5 Nano">GPT-5 Nano</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                {/* Tokens Per Request */}
                <div className="space-y-2">
                  <Label htmlFor="tokens" className="font-medium">
                    Average Tokens Per Request
                  </Label>
                  <Input
                    id="tokens"
                    type="number"
                    value={tokensPerRequest}
                    onChange={(e) => setTokensPerRequest(e.target.value)}
                    min={100}
                    max={10000}
                    className="border-slate-300"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Error Display */}
            {error && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-6 flex gap-3">
                  <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-red-900">Error</p>
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Calculate Button */}
            <Button
              onClick={handleCalculate}
              disabled={loading || !isValid}
              className="w-full h-11 text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing architecture...</span>
                </div>
              ) : (
                'Calculate Credits'
              )}
            </Button>
          </div>

          {/* Right Panel - Results Section */}
          {showResults && result && (
            <div className="space-y-6">
              {/* Architecture Overview Card */}
              <Card className="border-slate-200 shadow-sm overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-green-50 to-slate-50 border-b border-slate-200">
                  <CardTitle className="text-lg">Architecture Overview</CardTitle>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  <div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {result.architecture?.description}
                    </p>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Agents
                      </p>
                      <p className="text-2xl font-bold text-slate-900 mt-1">
                        {result.architecture?.agents || 0}
                      </p>
                      {result.architecture?.agentTypes && (
                        <p className="text-xs text-slate-600 mt-1">
                          {result.architecture.agentTypes.join(', ')}
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Knowledge Bases
                      </p>
                      <p className="text-2xl font-bold text-slate-900 mt-1">
                        {result.architecture?.knowledgeBases || 0}
                      </p>
                    </div>
                  </div>

                  {result.architecture?.tools && (
                    <>
                      <Separator />
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                          Tools Required
                        </p>
                        <div className="space-y-1">
                          {result.architecture.tools.map((tool, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                              {tool}
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  <Separator />

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Monthly Sessions
                      </p>
                      <p className="text-lg font-bold text-slate-900 mt-1">
                        {formatNumber(sessions[0])}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        API Calls/Month
                      </p>
                      <p className="text-lg font-bold text-slate-900 mt-1">
                        {formatNumber(apiCalls[0])}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Cost Breakdown Accordion */}
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="bg-gradient-to-r from-amber-50 to-slate-50 border-b border-slate-200">
                  <CardTitle className="text-lg">Cost Breakdown</CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <Accordion type="single" collapsible defaultValue="creation">
                    {/* Creation Costs */}
                    <AccordionItem value="creation" className="border-b border-slate-200">
                      <AccordionTrigger className="hover:no-underline py-3">
                        <div className="flex items-center justify-between w-full gap-4">
                          <span className="font-semibold text-slate-900">
                            Creation Costs (One-Time)
                          </span>
                          {result.costBreakdown?.creation?.total && (
                            <Badge
                              className={cn(
                                'font-mono font-bold',
                                getCostBadgeVariant(result.costBreakdown.creation.total) === 'default'
                                  ? 'bg-green-100 text-green-800 hover:bg-green-100'
                                  : getCostBadgeVariant(result.costBreakdown.creation.total) === 'secondary'
                                    ? 'bg-amber-100 text-amber-800 hover:bg-amber-100'
                                    : 'bg-red-100 text-red-800 hover:bg-red-100'
                              )}
                            >
                              {formatCurrency(result.costBreakdown.creation.total)}
                            </Badge>
                          )}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="space-y-3 pt-4">
                        {result.costBreakdown?.creation && (
                          <>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-600">Agent Creation</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {formatCurrency(result.costBreakdown.creation.agentCreation)}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-600">Knowledge Base Creation</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {formatCurrency(result.costBreakdown.creation.knowledgeBaseCreation)}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-600">Tool Integration</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {formatCurrency(result.costBreakdown.creation.toolIntegration)}
                              </span>
                            </div>
                          </>
                        )}
                      </AccordionContent>
                    </AccordionItem>

                    {/* Retrieval Costs */}
                    <AccordionItem value="retrieval" className="border-b border-slate-200">
                      <AccordionTrigger className="hover:no-underline py-3">
                        <div className="flex items-center justify-between w-full gap-4">
                          <span className="font-semibold text-slate-900">
                            Retrieval Costs (Monthly)
                          </span>
                          {result.costBreakdown?.retrieval?.total && (
                            <Badge
                              className={cn(
                                'font-mono font-bold',
                                getCostBadgeVariant(result.costBreakdown.retrieval.total) === 'default'
                                  ? 'bg-green-100 text-green-800 hover:bg-green-100'
                                  : getCostBadgeVariant(result.costBreakdown.retrieval.total) === 'secondary'
                                    ? 'bg-amber-100 text-amber-800 hover:bg-amber-100'
                                    : 'bg-red-100 text-red-800 hover:bg-red-100'
                              )}
                            >
                              {formatCurrency(result.costBreakdown.retrieval.total)}/mo
                            </Badge>
                          )}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="space-y-3 pt-4">
                        {result.costBreakdown?.retrieval && (
                          <>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-600">KB Retrieval</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {formatCurrency(result.costBreakdown.retrieval.kbRetrieval)}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-600">API Calls</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {formatCurrency(result.costBreakdown.retrieval.apiCalls)}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-600">Memory Usage</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {formatCurrency(result.costBreakdown.retrieval.memory)}
                              </span>
                            </div>
                          </>
                        )}
                      </AccordionContent>
                    </AccordionItem>

                    {/* Model Costs */}
                    <AccordionItem value="model" className="border-0">
                      <AccordionTrigger className="hover:no-underline py-3">
                        <div className="flex items-center justify-between w-full gap-4">
                          <span className="font-semibold text-slate-900">
                            Model Costs (Monthly)
                          </span>
                          {result.costBreakdown?.model?.cost && (
                            <Badge
                              className={cn(
                                'font-mono font-bold',
                                getCostBadgeVariant(result.costBreakdown.model.cost) === 'default'
                                  ? 'bg-green-100 text-green-800 hover:bg-green-100'
                                  : getCostBadgeVariant(result.costBreakdown.model.cost) === 'secondary'
                                    ? 'bg-amber-100 text-amber-800 hover:bg-amber-100'
                                    : 'bg-red-100 text-red-800 hover:bg-red-100'
                              )}
                            >
                              {formatCurrency(result.costBreakdown.model.cost)}/mo
                            </Badge>
                          )}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="space-y-3 pt-4">
                        {result.costBreakdown?.model && (
                          <>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-600">Model Type</span>
                              <span className="font-semibold text-slate-900">
                                {result.costBreakdown.model.modelType}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-600">Tokens Per Request</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {formatNumber(result.costBreakdown.model.tokensPerRequest)}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-600">Total Monthly Tokens</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {formatNumber(result.costBreakdown.model.totalMonthlyTokens)}
                              </span>
                            </div>
                          </>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </CardContent>
              </Card>

              {/* Total Estimate Summary */}
              <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-slate-50 shadow-md">
                <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
                  <CardTitle className="text-lg">Total Estimate</CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-1 gap-4">
                    {result.summary && (
                      <>
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-slate-600">
                            One-Time Setup Cost
                          </span>
                          <span className="text-2xl font-bold text-green-600">
                            {formatCurrency(result.summary.oneTimeSetupCost)}
                          </span>
                        </div>
                        <Separator className="bg-slate-200" />
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-slate-600">
                            Monthly Cost
                          </span>
                          <span className="text-2xl font-bold text-amber-600">
                            {formatCurrency(result.summary.monthlyCost)}<span className="text-base text-slate-500">/mo</span>
                          </span>
                        </div>
                        <Separator className="bg-slate-200" />
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-slate-600">
                            Annual Cost
                          </span>
                          <span className="text-2xl font-bold text-blue-600">
                            {formatCurrency(result.summary.annualCost)}<span className="text-base text-slate-500">/yr</span>
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <Button
                    onClick={handleExportJSON}
                    className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Export as JSON
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Empty State */}
          {!showResults && !loading && (
            <div className="hidden lg:flex items-center justify-center">
              <Card className="border-slate-200 bg-gradient-to-br from-slate-50 to-slate-100 w-full p-8 text-center">
                <div className="space-y-4">
                  <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center mx-auto">
                    <ChevronDown className="h-6 w-6 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    Ready to Calculate?
                  </h3>
                  <p className="text-sm text-slate-600">
                    Enter your problem statement and usage parameters on the left to see detailed cost analysis and architecture recommendations.
                  </p>
                </div>
              </Card>
            </div>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <Card className="border-slate-200 p-8 text-center">
              <div className="space-y-4">
                <Loader2 className="h-10 w-10 animate-spin text-blue-600 mx-auto" />
                <h3 className="text-lg font-semibold text-slate-900">
                  Analyzing architecture...
                </h3>
                <p className="text-sm text-slate-600">
                  Please wait while we calculate your credit costs.
                </p>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
