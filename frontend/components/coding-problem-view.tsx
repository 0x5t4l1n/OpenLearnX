"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/context/auth-context"
import { useRouter } from "next/navigation"
import { toast } from "react-hot-toast"
import type { CodingProblem, CodeExecutionResult } from "@/lib/types"
import { CodeEditor } from "./code-editor"
import { TestResultsPanel } from "./test-results-panel"
import { SolutionTabs } from "./solution-tabs"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"
import api from "@/lib/api"

interface CodingProblemViewProps {
  problemId: string
}

export function CodingProblemView({ problemId }: CodingProblemViewProps) {
  return <CodingProblemWorkspace key={problemId} problemId={problemId} />
}

function CodingProblemWorkspace({ problemId }: CodingProblemViewProps) {
  const { user, isLoadingAuth, token } = useAuth()
  const router = useRouter()
  const [problem, setProblem] = useState<CodingProblem | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null)
  const [executionResults, setExecutionResults] = useState<CodeExecutionResult | null>(null)
  const [isLoadingProblem, setIsLoadingProblem] = useState(true)
  const [isExecutingCode, setIsExecutingCode] = useState(false)
  const [isSubmittingSolution, setIsSubmittingSolution] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fallback list is used until (or unless) the compiler service reports its languages.
  const [availableLanguages, setAvailableLanguages] = useState<string[]>(["python", "javascript", "java"])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res: any = await api.get("/api/compiler/languages")
        const data = res?.data ?? res
        const ids = Array.isArray(data?.languages)
          ? data.languages.map((l: any) => (typeof l === "string" ? l : l?.id)).filter(Boolean)
          : []
        if (!cancelled && ids.length > 0) setAvailableLanguages(ids)
      } catch {
        // keep the fallback list
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!isLoadingAuth && !user) {
      // Allow either MetaMask or email auth
      toast.error("Please login to view coding problems.")
      router.push("/")
      return
    }

    let cancelled = false
    const fetchProblem = async () => {
      setIsLoadingProblem(true)
      setError(null)
      try {
        const response = await api.get<CodingProblem>(`/api/coding/problems/${problemId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        if (!cancelled) setProblem(response.data)
      } catch (err: any) {
        if (cancelled) return
        console.error("Failed to fetch coding problem:", err)
        setError(err.response?.data?.message || "Failed to load coding problem.")
        toast.error(err.response?.data?.message || "Failed to load coding problem.")
      } finally {
        if (!cancelled) setIsLoadingProblem(false)
      }
    }

    if (user) {
      // Only fetch if user is logged in
      fetchProblem()
    }
    return () => {
      cancelled = true
    }
  }, [user, isLoadingAuth, router, problemId, token])

  const starterCode = problem?.initial_code
  const starterLanguages = Object.keys(starterCode ?? {})
  const defaultLanguage = starterLanguages.includes("python") ? "python" : (starterLanguages[0] ?? "python")
  const language = selectedLanguage ?? defaultLanguage
  const code = drafts[language] ?? starterCode?.[language] ?? ""

  const handleCodeChange = (nextCode: string) => {
    setDrafts((previous) => ({ ...previous, [language]: nextCode }))
  }

  const handleRunCode = async () => {
    if (!problem || !code || !token) {
      toast.error("Please connect your MetaMask wallet to run code.")
      return // Ensure token exists for this action
    }
    setIsExecutingCode(true)
    setExecutionResults(null)
    try {
      const response = await api.post<CodeExecutionResult>(
        "/api/coding/run",
        {
          problem_id: problem.id,
          code,
          language,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )
      setExecutionResults(response.data)
      if (response.data.correct) {
        toast.success("Code ran successfully and passed tests!")
      } else {
        toast.error("Code ran, but failed some tests.")
      }
    } catch (err: any) {
      console.error("Failed to run code:", err)
      toast.error(err.response?.data?.message || "Failed to run code.")
    } finally {
      setIsExecutingCode(false)
    }
  }

  const handleSubmitSolution = async () => {
    if (!problem || !code || !token) {
      toast.error("Please connect your MetaMask wallet to submit solutions.")
      return // Ensure token exists for this action
    }
    setIsSubmittingSolution(true)
    try {
      const response = await api.post<CodeExecutionResult>(
        "/api/coding/submit",
        {
          problem_id: problem.id,
          code,
          language,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )
      setExecutionResults(response.data)
      if (response.data.correct) {
        toast.success("Solution submitted successfully and passed all tests!")
        setProblem((prev) => (prev ? { ...prev, solved: true } : null)) // Mark as solved
      } else {
        toast.error("Solution submitted, but failed some tests. Keep trying!")
      }
    } catch (err: any) {
      console.error("Failed to submit solution:", err)
      toast.error(err.response?.data?.message || "Failed to submit solution.")
    } finally {
      setIsSubmittingSolution(false)
    }
  }

  if (isLoadingAuth || isLoadingProblem) {
    return (
      <div className="flex justify-center items-center min-h-[calc(100vh-64px)]">
        <Loader2 className="h-8 w-8 animate-spin text-primary-purple" />
        <span className="ml-2 text-lg">Loading problem...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-[calc(100vh-64px)] text-red-500">
        <p>{error}</p>
      </div>
    )
  }

  if (!problem) {
    return (
      <div className="flex justify-center items-center min-h-[calc(100vh-64px)] text-gray-600 dark:text-gray-300">
        <p className="text-xl">Coding problem not found.</p>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8 px-4 grid grid-cols-1 lg:grid-cols-2 gap-8 min-h-[calc(100vh-64px)]">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-primary-purple">{problem.title}</h1>
        <SolutionTabs problemDescription={problem.description} testCases={problem.test_cases ?? []} />
      </div>
      <div className="space-y-6">
        <CodeEditor
          code={code}
          onCodeChange={handleCodeChange}
          language={language}
          onLanguageChange={setSelectedLanguage}
          availableLanguages={availableLanguages}
        />
        <div className="flex gap-4 justify-end">
          <Button
            onClick={handleRunCode}
            disabled={isExecutingCode || isSubmittingSolution || !token} // Disable if no token
            className="bg-primary-purple hover:bg-primary-purple/90 text-white"
          >
            {isExecutingCode && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Run Code
          </Button>
          <Button
            onClick={handleSubmitSolution}
            disabled={isExecutingCode || isSubmittingSolution || problem.solved || !token} // Disable if no token
            className="bg-primary-blue hover:bg-primary-blue/90 text-white"
          >
            {isSubmittingSolution && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {problem.solved ? "Solved!" : "Submit"}
          </Button>
        </div>
        <TestResultsPanel results={executionResults} isLoading={isExecutingCode} />
      </div>
    </div>
  )
}
