"use client"

import { useState } from "react"
import { Command, Loader2, Eye, EyeOff, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useToast } from "@/components/ui/use-toast" // Check your import path for useToast

export default function LoginPage() {
  const { toast } = useToast()
  
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    // Simulate a brief loading state for better UX
    setTimeout(() => {
      // 1. Set the demo authentication token
      localStorage.setItem("demo_auth", "true")

      // 2. Show success message
      toast({
        title: "Demo Access Granted",
        description: "Redirecting to dashboard...",
      })
      
      // 3. Force a hard redirect to ensure the Dashboard reloads and checks localStorage
      window.location.href = "/"
    }, 800)
  }

  return (
    <div className="relative h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-[40%_60%] lg:px-0 bg-background text-foreground transition-colors duration-300">
      
      {/* Left Side: Branding */}
      <div className="relative hidden h-full flex-col bg-muted p-10 text-primary-foreground dark:border-r border-border lg:flex">
        <div className="absolute inset-0 overflow-hidden">
          <video
            src="/login.mp4"
            autoPlay
            loop
            muted
            playsInline
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-primary/75 dark:bg-primary/90 transition-colors duration-300" />
        </div>

        <div className="relative z-20 flex items-center text-lg font-medium">
          <div className="mr-2 rounded-md bg-primary-foreground/20 p-1">
            <Command className="h-6 w-6" />
          </div>
          CrownFoods BMP
        </div>
        <div className="relative z-20 mt-auto">
          <blockquote className="space-y-2">
            <p className="text-lg">
              &ldquo;Streamlining manufacturing operations, inventory, and personnel management in one unified platform.&rdquo;
            </p>
            <footer className="text-sm opacity-80">CrownFoods Manufacturing System</footer>
          </blockquote>
        </div>
      </div>

      {/* Right Side: Login Form */}
      <div className="flex h-full items-center justify-center p-4 lg:p-8 bg-background">
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
          
          <div className="flex flex-col space-y-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Welcome back
            </h1>
            <p className="text-sm text-muted-foreground">
              Demo Mode: Click Sign In to continue.
            </p>
          </div>

          <div className="grid gap-6">
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4">
                
                {/* Username Field */}
                <div className="grid gap-2">
                  <Label htmlFor="username" className="text-foreground">Username</Label>
                  <Input
                    id="username"
                    placeholder="Enter any username"
                    type="text"
                    autoCapitalize="none"
                    autoCorrect="off"
                    disabled={isLoading}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="bg-background text-foreground"
                  />
                </div>

                {/* Password Field */}
                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-foreground">Password</Label>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Any password"
                      autoCapitalize="none"
                      autoCorrect="off"
                      disabled={isLoading}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="bg-background text-foreground pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button disabled={isLoading} type="submit" className="w-full">
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing In...
                    </>
                  ) : (
                    "Sign In"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}