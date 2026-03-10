import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Activity, AlertTriangle, MonitorPlay, Power, Youtube } from "lucide-react"

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline">
            <Activity className="mr-2 h-4 w-4" />
            System Logs
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Channels Active</CardTitle>
            <Youtube className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12</div>
            <p className="text-xs text-muted-foreground mt-1">
              +2 from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Queued Jobs</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">42</div>
            <p className="text-xs text-muted-foreground mt-1">
              Across 5 active pipelines
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Published Today</CardTitle>
            <MonitorPlay className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-muted-foreground mt-1">
              +14% daily average
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Blocked Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3</div>
            <p className="text-xs text-yellow-500/80 mt-1">
              Requires manual review
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Error Count (24h)</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1</div>
            <p className="text-xs text-destructive/80 mt-1">
              Generation failures
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Pipeline Activity</CardTitle>
            <CardDescription>
              Latest movements across your automation channels.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {[
                { channel: "TechInsider", action: "Video Published", title: "Top 10 Gadgets 2024", time: "10 mins ago", status: "success" },
                { channel: "HistoryFacts", action: "Script Generated", title: "Roman Empire Secrets", time: "1 hour ago", status: "info" },
                { channel: "CryptoDaily", action: "Metadata Blocked", title: "Bitcoin Halving Analysis", time: "2 hours ago", status: "warning" },
                { channel: "TechInsider", action: "Voiceover Created", title: "AI Revolution", time: "4 hours ago", status: "info" },
                { channel: "DailyNews", action: "Generation Failed", title: "Market Update", time: "5 hours ago", status: "error" },
              ].map((item, i) => (
                <div key={i} className="flex items-center">
                  <span className="relative flex h-2 w-2 mr-4">
                    <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                      item.status === 'success' ? 'bg-green-500' :
                      item.status === 'warning' ? 'bg-yellow-500' :
                      item.status === 'error' ? 'bg-destructive' :
                      'bg-blue-500'
                    }`}></span>
                  </span>
                  <div className="ml-0 space-y-1">
                    <p className="text-sm font-medium leading-none">{item.action}: {item.title}</p>
                    <p className="text-sm text-muted-foreground">{item.channel}</p>
                  </div>
                  <div className="ml-auto font-medium text-xs text-muted-foreground">
                    {item.time}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3 border-destructive/50 bg-destructive/5">
          <CardHeader>
            <CardTitle className="flex items-center text-destructive">
              <Power className="mr-2 h-5 w-5" />
              Global Publish Switch
            </CardTitle>
            <CardDescription>
              Emergency control to strictly halt all outbound channel publications.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center p-6 gap-6">
            <div className="text-center space-y-2">
              <h3 className="font-semibold text-xl">Current Status: ACTIVE</h3>
              <p className="text-sm text-muted-foreground text-balance">
                The system is currently allowed to automatically publish finalized videos to attached YouTube channels.
              </p>
            </div>
            <Button variant="destructive" size="lg" className="w-full text-lg h-14 font-bold shadow-lg shadow-destructive/20">
              KILL ALL PUBLISHING
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
