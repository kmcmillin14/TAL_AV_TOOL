'use client'

import { useRef, useState } from 'react'

const hasFiles = (e: React.DragEvent) => e.dataTransfer.types.includes('Files')

/** Drop a file anywhere on the page to import it (Home, Start). Spread `dropProps` on the page's outer element;
 *  `dragging` lights the import control while a file is over it. */
export function useFileDrop(onFile: (file: File) => void) {
  const [dragging, setDragging] = useState(false)
  // Enter/leave fire in pairs as the pointer crosses child elements: count them to know when it really leaves.
  const depth = useRef(0)
  const dropProps = {
    onDragEnter: (e: React.DragEvent) => { if (hasFiles(e)) { depth.current++; setDragging(true) } },
    onDragLeave: (e: React.DragEvent) => { if (hasFiles(e) && --depth.current <= 0) { depth.current = 0; setDragging(false) } },
    onDragOver: (e: React.DragEvent) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' } },
    // preventDefault keeps the browser from opening the file in the tab.
    onDrop: (e: React.DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault(); depth.current = 0; setDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) onFile(file)
    },
  }
  return { dragging, dropProps }
}
