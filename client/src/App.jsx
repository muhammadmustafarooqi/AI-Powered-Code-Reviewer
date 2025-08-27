import { useState, useEffect, useRef } from 'react'
import "prismjs/themes/prism-tomorrow.css"
import Editor from "react-simple-code-editor"
import prism from "prismjs"
import Markdown from "react-markdown"
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import axios from 'axios'
import './App.css'

function App() {
  // Remove unused count state
  const [code, setCode] = useState(`function sum(a, b) {
  return a + b;
}

// Test the function
console.log(sum(2, 3));`)

  const [review, setReview] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [copySuccess, setCopySuccess] = useState('')
  const reviewRef = useRef(null)

  useEffect(() => {
    prism.highlightAll()
  }, [])

  // Save code to localStorage
  useEffect(() => {
    const savedCode = localStorage.getItem('savedCode')
    if (savedCode) {
      setCode(savedCode)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('savedCode', code)
  }, [code])

  async function reviewCode() {
    if (!code.trim()) {
      setError('Please enter some code to review')
      return
    }

    setIsLoading(true)
    setError('')
    setReview('')

    try {
      const response = await axios.post('http://localhost:3000/ai/get-review', { code })
      setReview(response.data.review || "No review available.")
    } catch (err) {
      console.error('Review failed:', err)
      setError('Failed to generate review. Please check your connection and try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Copy code function
  const copyToClipboard = async (text, type = 'code') => {
    try {
      await navigator.clipboard.writeText(text)
      setCopySuccess(type)
      setTimeout(() => setCopySuccess(''), 2000)
    } catch (err) {
      console.error('Failed to copy: ', err)
      // Fallback for older browsers
      const textArea = document.createElement('textarea')
      textArea.value = text
      document.body.appendChild(textArea)
      textArea.select()
      try {
        document.execCommand('copy')
        setCopySuccess(type)
        setTimeout(() => setCopySuccess(''), 2000)
      } catch (fallbackErr) {
        console.error('Fallback copy failed: ', fallbackErr)
      }
      document.body.removeChild(textArea)
    }
  }

  // Add copy buttons to code blocks in review
  useEffect(() => {
    if (reviewRef.current) {
      const codeBlocks = reviewRef.current.querySelectorAll('pre')
      codeBlocks.forEach((block, index) => {
        // Remove existing copy button if any
        const existingButton = block.querySelector('.copy-code-btn')
        if (existingButton) {
          existingButton.remove()
        }

        // Create copy button
        const copyButton = document.createElement('button')
        copyButton.className = 'copy-code-btn'
        copyButton.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
            <path d="m5 15-4-4 4-4"></path>
            <path d="M11 17l-4-4 4-4"></path>
          </svg>
        `
        copyButton.title = 'Copy code'
        
        copyButton.onclick = (e) => {
          e.preventDefault()
          e.stopPropagation()
          const codeContent = block.querySelector('code')?.textContent || block.textContent
          copyToClipboard(codeContent, `block-${index}`)
          
          // Visual feedback
          copyButton.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20,6 9,17 4,12"></polyline>
            </svg>
          `
          setTimeout(() => {
            copyButton.innerHTML = `
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="m5 15-4-4 4-4"></path>
                <path d="M11 17l-4-4 4-4"></path>
              </svg>
            `
          }, 1500)
        }

        // Position the button
        block.style.position = 'relative'
        block.appendChild(copyButton)
      })
    }
  }, [review])

  // Handle keyboard shortcuts
  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
      e.preventDefault()
      reviewCode()
    }
  }

  // Clear error when user starts typing
  const handleCodeChange = (newCode) => {
    setCode(newCode)
    if (error) setError('')
  }

  return (
    <div className="app" onKeyDown={handleKeyDown}>
      <header className="app-header">
        <h1>🤖 AI Code Reviewer</h1>
        <div className="stats">
          {code.length} chars • {code.split('\n').length} lines
        </div>
      </header>

      <main className="app-main">
        <div className="left">
          <div className="section-header">
            <h2>Your Code</h2>
            <div className="header-actions">
              <button
                className={`copy-main-btn ${copySuccess === 'main' ? 'copied' : ''}`}
                onClick={() => copyToClipboard(code, 'main')}
                title="Copy all code"
              >
                {copySuccess === 'main' ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="20,6 9,17 4,12"></polyline>
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                  </svg>
                )}
                {copySuccess === 'main' ? 'Copied!' : 'Copy'}
              </button>
              <span className="hint">Press Ctrl+R to review</span>
            </div>
          </div>
          
          <div className="code-container">
            <Editor
              value={code}
              onValueChange={handleCodeChange}
              highlight={code => prism.highlight(code, prism.languages.javascript, "javascript")}
              padding={16}
              style={{
                fontFamily: '"Fira Code", "Monaco", "Menlo", monospace',
                fontSize: 14,
                lineHeight: 1.5,
                minHeight: "400px",
                outline: "none"
              }}
            />
          </div>
          
          <div className="button-container">
            <button
              onClick={reviewCode}
              disabled={isLoading || !code.trim()}
              className={`review-btn ${isLoading ? 'loading' : ''}`}
            >
              {isLoading ? (
                <>
                  <span className="spinner"></span>
                  Analyzing...
                </>
              ) : (
                <>
                  <span className="icon">🔍</span>
                  Review Code
                </>
              )}
            </button>
            
            {error && (
              <div className="error-message">
                <span className="error-icon">⚠️</span>
                {error}
              </div>
            )}
          </div>
        </div>

        <div className="right">
          <div className="section-header">
            <h2>AI Review</h2>
            {review && !isLoading && (
              <button 
                className="export-btn"
                onClick={() => exportReview(code, review)}
                title="Export as markdown"
              >
                📥 Export
              </button>
            )}
          </div>
          
          <div className="review-container" ref={reviewRef}>
            {isLoading ? (
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p>Analyzing your code...</p>
              </div>
            ) : review ? (
              <div className="review-content">
                <Markdown rehypePlugins={[rehypeHighlight]}>
                  {review}
                </Markdown>
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">📝</div>
                <h3>No review yet</h3>
                <p>Click "Review Code" or press Ctrl+R to get AI feedback on your code</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

// Helper function to export review
function exportReview(code, review) {
  const timestamp = new Date().toLocaleDateString()
  const content = `# Code Review - ${timestamp}\n\n## Code:\n\`\`\`javascript\n${code}\n\`\`\`\n\n## Review:\n${review}`
  
  const blob = new Blob([content], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `code-review-${Date.now()}.md`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export default App