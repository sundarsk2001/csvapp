"use client"

import React, { useState, useRef, useMemo } from "react"
import axios from "axios"
import { useVirtualizer } from "@tanstack/react-virtual"
import { debounce } from "lodash"

interface Book {
  Title: string
  Author: string
  Genre: string
  PublishedYear: number
  ISBN: string
}

interface EditHistory {
  [key: number]: {
    [key: string]: any
  }
}

export default function Home() {
  const [books, setBooks] = useState<Book[]>([])
  const [originalBooks, setOriginalBooks] = useState<Book[]>([])
  const [editHistory, setEditHistory] = useState<EditHistory>({})
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({ genre: "", author: "", year: "" })
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const parentRef = useRef<HTMLDivElement>(null)
  const API_BASE = "http://localhost:8000"

  // Upload CSV
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLoading(true)
    const formData = new FormData()
    formData.append("file", file)
    try {
      const res = await axios.post(`${API_BASE}/api/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      setBooks(res.data.data)
      setOriginalBooks(res.data.data)
      setEditHistory({})
    } catch (error) {
      console.error(error)
      alert("Error uploading CSV")
    } finally {
      setLoading(false)
    }
  }

  // Generate Sample Data
  const generateSampleData = async () => {
    setLoading(true)
    try {
      const res = await axios.get(`${API_BASE}/api/generate-sample?rows=10000`)
      setBooks(res.data.data)
      setOriginalBooks(res.data.data)
      setEditHistory({})
    } catch (error) {
      console.error(error)
      alert("Error generating sample data")
    } finally {
      setLoading(false)
    }
  }

  // Handle Edit
  const handleEdit = (index: number, field: keyof Book, value: string) => {
    setBooks((prevBooks) => {
      const updated = [...prevBooks]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
    setEditHistory((prev) => ({
      ...prev,
      [index]: { ...prev[index], [field]: value },
    }))
  }

  // Reset edits
  const resetEdits = () => {
    setBooks(originalBooks)
    setEditHistory({})
  }

  // Download CSV
  const downloadCSV = async () => {
    try {
      const res = await axios.post(`${API_BASE}/api/download`, { records: books }, { responseType: "blob" })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement("a")
      link.href = url
      link.setAttribute("download", "edited_books.csv")
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      console.error(error)
      alert("Error downloading CSV")
    }
  }

  // Sorting
  const handleSort = (key: string) => {
    let direction: "asc" | "desc" = "asc"
    if (sortConfig?.key === key && sortConfig.direction === "asc") direction = "desc"
    const sortedBooks = [...books].sort((a, b) => {
      if (a[key as keyof Book] < b[key as keyof Book]) return direction === "asc" ? -1 : 1
      if (a[key as keyof Book] > b[key as keyof Book]) return direction === "asc" ? 1 : -1
      return 0
    })
    setBooks(sortedBooks)
    setSortConfig({ key, direction })
  }

  // Filters with debounce
  const debouncedSetFilters = useMemo(() =>
    debounce((field: string, value: string) => {
      setFilters((prev) => ({ ...prev, [field]: value }))
    }, 300),
    []
  )

  const filteredBooks = books.filter(
    (book) =>
      (filters.genre === "" || book.Genre.toLowerCase().includes(filters.genre.toLowerCase())) &&
      (filters.author === "" || book.Author.toLowerCase().includes(filters.author.toLowerCase())) &&
      (filters.year === "" || book.PublishedYear.toString().includes(filters.year))
  )

  const isEdited = (index: number, field: string) => editHistory[index]?.[field] !== undefined

  // Virtualization
  const rowVirtualizer = useVirtualizer({
    count: filteredBooks.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 50,
  })

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Notion Press Media CSV Editor</h1>

        {/* Controls */}
        <div className="flex flex-wrap gap-4 mb-4">
          <input type="file" accept=".csv" onChange={handleFileUpload} ref={fileInputRef} className="hidden" />
          <button onClick={() => fileInputRef.current?.click()} className="cursor-pointer bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600" disabled={loading}>Upload CSV</button>
          <button onClick={generateSampleData} className="cursor-pointer bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600" disabled={loading}>Generate Sample Data</button>
          <button onClick={resetEdits} className="cursor-pointer bg-yellow-500 text-white px-4 py-2 rounded hover:bg-yellow-600" disabled={books.length === 0}>Reset All Edits</button>
          <button onClick={downloadCSV} className="cursor-pointer bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600" disabled={books.length === 0}>Download CSV</button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <input type="text" placeholder="Filter by Genre" onChange={(e) => debouncedSetFilters("genre", e.target.value)} className="border rounded px-3 py-2 text-black placeholder:text-black" />
          <input type="text" placeholder="Filter by Author" onChange={(e) => debouncedSetFilters("author", e.target.value)} className="border rounded px-3 py-2 text-black placeholder:text-black" />
          <input type="text" placeholder="Filter by Year" onChange={(e) => debouncedSetFilters("year", e.target.value)} className="border rounded px-3 py-2 text-black placeholder:text-black" />
        </div>

        {/* Stats */}
        {books.length > 0 && <div className="text-sm text-gray-600 mb-2">Showing {filteredBooks.length} of {books.length} records | Edited rows: {Object.keys(editHistory).length}</div>}

        {/* Loading */}
        {loading && <div className="text-center py-8"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div><p className="mt-2">Processing...</p></div>}

        {/* Virtualized Table */}
        {!loading && books.length > 0 && (
          <div ref={parentRef} className="bg-white rounded-lg shadow overflow-auto h-[600px]">
            {/* Header */}
            <div className="grid grid-cols-5 bg-black border-b border-gray-200 sticky top-0 z-10">
              {["Title", "Author", "Genre", "PublishedYear", "ISBN"].map((header) => (
                <div key={header} className="p-2 font-bold cursor-pointer hover:bg-gray-800 flex items-center" onClick={() => handleSort(header)}>
                  {header}{sortConfig?.key === header && <span className="ml-1">{sortConfig.direction === "asc" ? "↑" : "↓"}</span>}
                </div>
              ))}
            </div>

            {/* Virtualized Rows */}
            <div style={{ height: rowVirtualizer.getTotalSize(), position: "relative" }}>
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const book = filteredBooks[virtualRow.index]
                return (
                  <div key={virtualRow.index} className="bg-black hover:bg-gray-900" style={{ position: "absolute", top: 0, left: 0, width: "100%", height: virtualRow.size, transform: `translateY(${virtualRow.start}px)`, display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", borderBottom: "1px solid #e5e7eb" }}>
                    {Object.entries(book).map(([key, value]) => (
                      <div key={key} className={`p-2 ${isEdited(virtualRow.index, key) ? "bg-gray-700 " : ""}`}>
                        <input type="text" value={value} onChange={(e) => handleEdit(virtualRow.index, key as keyof Book, e.target.value)} className="w-full border-none focus:ring-1 focus:ring-blue-500 px-2 py-1" />
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && books.length === 0 && (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-500 text-lg">Upload a CSV file or generate sample data to get started</p>
          </div>
        )}
      </div>
    </div>
  )
}























// "use client"
// import { useState, useRef } from 'react'
// import axios from 'axios'

// interface Book {
//   Title: string
//   Author: string
//   Genre: string
//   PublishedYear: number
//   ISBN: string
// }

// interface EditHistory {
//   [key: number]: {
//     [key: string]: any
//   }
// }

// export default function Home() {
//   const [books, setBooks] = useState<Book[]>([])
//   const [originalBooks, setOriginalBooks] = useState<Book[]>([])
//   const [loading, setLoading] = useState(false)
//   const [editHistory, setEditHistory] = useState<EditHistory>({})
//   const [filters, setFilters] = useState({
//     genre: '',
//     author: '',
//     year: ''
//   })
//   const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null)
//   const fileInputRef = useRef<HTMLInputElement>(null)

//   const API_BASE = 'http://localhost:8000'

//   const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
//     const file = event.target.files?.[0]
//     if (!file) return

//     setLoading(true)
//     const formData = new FormData()
//     formData.append('file', file)

//     try {
//       const response = await axios.post(`${API_BASE}/api/upload`, formData, {
//         headers: { 'Content-Type': 'multipart/form-data' }
//       })
//       setBooks(response.data.data)
//       setOriginalBooks(response.data.data)
//       setEditHistory({})
//     } catch (error) {
//       console.error('Upload error:', error)
//       alert('Error uploading file')
//     } finally {
//       setLoading(false)
//     }
//   }

//   const generateSampleData = async () => {
//     setLoading(true)
//     try {
//       const response = await axios.get(`${API_BASE}/api/generate-sample?rows=10000`)
//       setBooks(response.data.data)
//       setOriginalBooks(response.data.data)
//       setEditHistory({})
//     } catch (error) {
//       console.error('Generation error:', error)
//       alert('Error generating sample data')
//     } finally {
//       setLoading(false)
//     }
//   }

//   const handleEdit = (index: number, field: keyof Book, value: string) => {
//     const updatedBooks = [...books]
//     updatedBooks[index] = { ...updatedBooks[index], [field]: value }
//     setBooks(updatedBooks)

//     // Track edits
//     setEditHistory(prev => ({
//       ...prev,
//       [index]: {
//         ...prev[index],
//         [field]: value
//       }
//     }))
//   }

//   const resetEdits = () => {
//     setBooks(originalBooks)
//     setEditHistory({})
//   }

//   const downloadCSV = async () => {
//     try {
//       const response = await axios.post(`${API_BASE}/api/download`, {
//         records: books
//       }, {
//         responseType: 'blob'
//       })

//       const url = window.URL.createObjectURL(new Blob([response.data]))
//       const link = document.createElement('a')
//       link.href = url
//       link.setAttribute('download', 'edited_books.csv')
//       document.body.appendChild(link)
//       link.click()
//       link.remove()
//     } catch (error) {
//       console.error('Download error:', error)
//       alert('Error downloading CSV')
//     }
//   }

//   const handleSort = (key: string) => {
//     let direction: 'asc' | 'desc' = 'asc'
//     if (sortConfig?.key === key && sortConfig.direction === 'asc') {
//       direction = 'desc'
//     }

//     const sortedBooks = [...books].sort((a, b) => {
//       if (a[key as keyof Book] < b[key as keyof Book]) return direction === 'asc' ? -1 : 1
//       if (a[key as keyof Book] > b[key as keyof Book]) return direction === 'asc' ? 1 : -1
//       return 0
//     })

//     setBooks(sortedBooks)
//     setSortConfig({ key, direction })
//   }

//   const filteredBooks = books.filter(book => {
//     return (
//       (filters.genre === '' || book.Genre.includes(filters.genre)) &&
//       (filters.author === '' || book.Author.includes(filters.author)) &&
//       (filters.year === '' || book.PublishedYear.toString().includes(filters.year))
//     )
//   })

//   const isEdited = (index: number, field: string) => {
//     return editHistory[index] && editHistory[index][field] !== undefined
//   }

//   return (
//     <div className="min-h-screen bg-gray-100 p-4">
//       <div className="max-w-7xl mx-auto">
//         <h1 className="text-3xl font-bold text-gray-900 mb-8">Book CSV Editor</h1>

//         {/* Controls */}
//         <div className="bg-white rounded-lg shadow p-6 mb-6">
//           <div className="flex flex-wrap gap-4 items-center">
//             <input
//               type="file"
//               accept=".csv"
//               onChange={handleFileUpload}
//               ref={fileInputRef}
//               className="hidden"
//             />
//             <button
//               onClick={() => fileInputRef.current?.click()}
//               className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 cursor-pointer"
//               disabled={loading}
//             >
//               Upload CSV
//             </button>
//             <button
//               onClick={generateSampleData}
//               className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 cursor-pointer"
//               disabled={loading}
//             >
//               Generate Sample Data
//             </button>
//             <button
//               onClick={resetEdits}
//               className="bg-yellow-500 text-white px-4 py-2 rounded hover:bg-yellow-600 cursor-pointer"
//               disabled={books.length === 0}
//             >
//               Reset All Edits
//             </button>
//             <button
//               onClick={downloadCSV}
//               className="bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600 cursor-pointer"
//               disabled={books.length === 0}
//             >
//               Download CSV
//             </button>
//           </div>

//           {/* Filters */}
//           <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
//             <input
//               type="text"
//               placeholder="Filter by Genre"
//               value={filters.genre}
//               onChange={(e) => setFilters({ ...filters, genre: e.target.value })}
//               className="border rounded px-3 py-2 placeholder:text-gray-800 text-black"
//             />
//             <input
//               type="text"
//               placeholder="Filter by Author"
//               value={filters.author}
//               onChange={(e) => setFilters({ ...filters, author: e.target.value })}
//               className="border rounded px-3 py-2 placeholder:text-gray-800 text-black"
//             />
//             <input
//               type="text"
//               placeholder="Filter by Year"
//               value={filters.year}
//               onChange={(e) => setFilters({ ...filters, year: e.target.value })}
//               className="border rounded px-3 py-2 placeholder:text-gray-800 text-black"
//             />
//           </div>

//           {/* Stats */}
//           {books.length > 0 && (
//             <div className="mt-4 text-sm text-gray-600">
//               Showing {filteredBooks.length} of {books.length} records |
//               Edited rows: {Object.keys(editHistory).length}
//             </div>
//           )}
//         </div>

//         {/* Loading */}
//         {loading && (
//           <div className="text-center py-8">
//             <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
//             <p className="mt-2">Processing...</p>
//           </div>
//         )}

//         {/* Table */}
//         {!loading && books.length > 0 && (
//           <div className="bg-white rounded-lg shadow overflow-hidden">
//             <div className="table-container">
//               <table className="min-w-full">
//                 <thead className="bg-gray-50">
//                   <tr>
//                     {['Title', 'Author', 'Genre', 'PublishedYear', 'ISBN'].map((header) => (
//                       <th
//                         key={header}
//                         className="px-6 py-3 text-left text-xs font-medium text-black uppercase tracking-wider cursor-pointer hover:bg-gray-100"
//                         onClick={() => handleSort(header)}
//                       >
//                         <div className="flex items-center">
//                           {header}
//                           {sortConfig?.key === header && (
//                             <span className="ml-1">
//                               {sortConfig.direction === 'asc' ? '↑' : '↓'}
//                             </span>
//                           )}
//                         </div>
//                       </th>
//                     ))}
//                   </tr>
//                 </thead>
//                 {/* <tbody className="bg-black divide-y divide-amber-100">
//                   {filteredBooks.map((book, index) => (
//                     <tr key={index} className="hover:bg-black">
//                       {Object.entries(book).map(([key, value]) => (
//                         <td
//                           key={key}
//                           className={`px-6 py-4 whitespace-nowrap text-sm ${
//                             isEdited(index, key) ? 'edited-cell' : ''
//                           }`}
//                         >
//                           <input
//                             type="text"
//                             value={value}
//                             onChange={(e) => handleEdit(index, key as keyof Book, e.target.value)}
//                             className="w-full bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-blue-500 px-2 py-1"
//                           />
//                         </td>
//                       ))}
//                     </tr>
//                   ))}
//                 </tbody> */}
//                 <tbody className="bg-black divide-y divide-gray-200">
//                   {filteredBooks.map((book, index) => (
//                     <tr key={index} className="hover:bg-gray-700 cursor-pointer">
//                       {Object.entries(book).map(([key, value]) => (
//                         <td
//                           key={key}
//                           className={`px-6 py-4 whitespace-nowrap text-sm ${isEdited(index, key) ? 'bg-gray-800' : ''
//                             }`}
//                         >
//                           <input
//                             type="text"
//                             value={value}
//                             onChange={(e) => handleEdit(index, key as keyof Book, e.target.value)}
//                             className="w-full bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-blue-500 px-2 py-1"
//                           />
//                         </td>
//                       ))}
//                     </tr>
//                   ))}
//                 </tbody>

//               </table>
//             </div>
//           </div>
//         )}

//         {/* Empty State */}
//         {!loading && books.length === 0 && (
//           <div className="text-center py-12 bg-white rounded-lg shadow">
//             <p className="text-gray-500 text-lg">Upload a CSV file or generate sample data to get started</p>
//           </div>
//         )}
//       </div>
//     </div>
//   )
// }