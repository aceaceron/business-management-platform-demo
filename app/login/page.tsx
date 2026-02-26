"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Eye, EyeOff, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
import Image from "next/image"

export default function LoginPage() {
  const router = useRouter()
  const { toast } = useToast()
  
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  
  const [authError, setAuthError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setAuthError(null)

    try {
      // Simulate a brief network delay for realism during the demo
      await new Promise((resolve) => setTimeout(resolve, 800))

      // Set the authentication flag required by the dashboard
      localStorage.setItem("demo_auth", "true")

      // Success - Bypass actual authentication
      toast({
        title: "Demo Mode",
        description: "Login successful. Redirecting...",
      })
      router.push("/")
      router.refresh()

    } catch (err: any) {
      setAuthError("An unexpected error occurred during demo login.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="relative h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-[60%_40%] lg:px-0 bg-background text-foreground transition-colors duration-300">
      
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
          {/* Overlay gracefully adapts slightly deeper in dark mode for better contrast */}
          <div className="absolute inset-0 bg-primary/75 dark:bg-primary/40 transition-colors duration-300" />
        </div>

        <div className="relative z-20 flex items-center">
          <div className="mr-3 p-2 rounded-lg">
            <Image 
              src="/icon.png" 
              alt="WorkFlow360 Logo" 
              width={160} 
              height={40} 
              className="h-8 w-auto object-contain"
            />
          </div>
          <span className="text-xl font-bold tracking-tight">CrownFoods</span>
        </div>
        
        <div className="relative z-20 mt-auto">
          <blockquote className="space-y-2">
            <p className="text-lg">
              &ldquo;Streamlining manufacturing operations, inventory, and personnel management in one unified platform.&rdquo;
            </p>
            <footer className="text-sm opacity-80 font-medium">v2025-02-25-alpha (Demo Mode)</footer>
          </blockquote>
        </div>
      </div>

      {/* Right Side: Login Form */}
      <div className="flex h-full items-center justify-center p-4 lg:p-8 bg-background">
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
          
          <div className="flex flex-col space-y-2 text-center">
            {/* Mobile Logo (Visible only on small screens) */}
            <div className="lg:hidden flex justify-center mb-4">
               <Image 
                src="/icon.png" 
                alt="WorkFlow360 Logo" 
                width={140} 
                height={35} 
                className="h-10 w-auto"
              />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Demo Access
            </h1>
            <p className="text-sm text-muted-foreground">
              Click "Sign In" below to explore the platform. No credentials required.
            </p>
          </div>

          <div className="grid gap-6">
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4">

                {authError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Login Failed</AlertTitle>
                    <AlertDescription>{authError}</AlertDescription>
                  </Alert>
                )}
                
                {/* Username Field */}
                <div className="grid gap-2">
                  <Label htmlFor="username" className="text-foreground">Username</Label>
                  <Input
                    id="username"
                    placeholder="demo_user"
                    type="text"
                    autoCapitalize="none"
                    autoCorrect="off"
                    disabled={isLoading}
                    value={username}
                    onChange={(e) => {
                        setUsername(e.target.value)
                        setAuthError(null)
                    }}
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
                      placeholder="••••••••"
                      autoCapitalize="none"
                      autoCorrect="off"
                      disabled={isLoading}
                      value={password}
                      onChange={(e) => {
                          setPassword(e.target.value)
                          setAuthError(null)
                      }}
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
                      Entering Demo...
                    </>
                  ) : (
                    "Sign In to Demo"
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