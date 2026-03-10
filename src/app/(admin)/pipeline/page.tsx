"use client"

import { useState } from "react"
import { PlaySquare, FastForward, CheckCircle2, XCircle, ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const STAGES = [
  "Topic Generation",
  "Script Writing",
  "Voiceover Creation",
  "Video Assembly",
  "Metadata Gen",
  "Publishing"
]

export default function PipelinePage() {
  const [running, setRunning] = useState(false)
  
  const handleTriggerRunNext = async () => {
    setRunning(true)
    try {
      await fetch('/api/pipeline/run-next', { method: 'POST' })
    } catch (e) {
      console.error(e)
    } finally {
      setTimeout(() => setRunning(false), 1000)
    }
  }

  const handleTriggerProcessNext = async () => {
    setRunning(true)
    try {
      await fetch('/api/publish/process-next', { method: 'POST' })
    } catch (e) {
      console.error(e)
    } finally {
      setTimeout(() => setRunning(false), 1000)
    }
  }

  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pipeline Control</h1>
          <p className="text-muted-foreground">Monitor and trigger automation workflows.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleTriggerRunNext} disabled={running}>
            <FastForward className="mr-2 h-4 w-4 text-orange-500" />
            Force Pipeline Tick
          </Button>
          <Button onClick={handleTriggerProcessNext} disabled={running}>
            <PlaySquare className="mr-2 h-4 w-4" />
            Force Publish Next
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pipeline Architecture</CardTitle>
          <CardDescription>
            The standard flow for absolute factory automation. Items move automatically via cron ticks.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between w-full overflow-x-auto py-4">
            {STAGES.map((stage, i) => (
              <div key={stage} className="flex items-center shrink-0">
                <div className="flex flex-col items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-primary/20 bg-primary/5 text-primary">
                    <span className="font-bold">{i + 1}</span>
                  </div>
                  <span className="text-sm font-medium">{stage}</span>
                </div>
                {i < STAGES.length - 1 && (
                  <ArrowRight className="mx-4 h-5 w-5 text-muted-foreground/30" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 flex-1">
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
              </span>
              In Progress
            </CardTitle>
            <CardDescription>Items currently moving through the pipeline.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-2 rounded-lg border p-3">
                <div className="flex justify-between items-start">
                  <p className="font-medium text-sm">TechInsider Video #{240 + i}</p>
                  <Badge variant="outline" className="text-[10px] uppercase">Script Writing</Badge>
                </div>
                <div className="w-full bg-secondary rounded-full h-1.5 mt-2">
                  <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${30 + (i * 10)}%` }}></div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <XCircle className="h-5 w-5" />
              Blocked
            </CardTitle>
            <CardDescription>Items stuck requiring manual intervention.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            <div className="flex flex-col gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3">
              <div className="flex justify-between items-start">
                <p className="font-medium text-sm text-destructive">HistoryFacts Video #92</p>
                <Badge variant="destructive" className="text-[10px] uppercase shadow-none ring-0">Metadata Gen</Badge>
              </div>
              <p className="text-xs text-destructive/80 mt-1">Error: Thumbnail generation failed (DALL-E timeout).</p>
              <div className="flex gap-2 mt-2">
                <Button variant="outline" size="sm" className="h-7 text-xs border-destructive/20 hover:bg-destructive/10">Retry</Button>
                <Button variant="outline" size="sm" className="h-7 text-xs border-destructive/20 hover:bg-destructive/10">Skip</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-500">
              <CheckCircle2 className="h-5 w-5" />
              Ready for Publish
            </CardTitle>
            <CardDescription>Finalized items waiting in the queue.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
             <div className="flex flex-col gap-2 rounded-lg border border-green-500/20 bg-green-500/5 p-3">
              <div className="flex justify-between items-start">
                <p className="font-medium text-sm text-green-500">CryptoDaily Market Update</p>
                <Badge className="bg-green-500/20 text-green-500 hover:bg-green-500/30 text-[10px] uppercase shadow-none text-foreground">Pending</Badge>
              </div>
              <p className="text-xs text-green-500/80 mt-1">Scheduled for 18:00 UTC</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
