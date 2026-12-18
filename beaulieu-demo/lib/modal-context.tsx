'use client'
import { createContext, useContext, useState } from 'react'
const ModalContext = createContext<{ open: () => void; close: () => void; isOpen: boolean } | null>(null)
export function ModalProvider({ children }: { children: React.ReactNode }) { const [isOpen, setOpen] = useState(false); return <ModalContext.Provider value={{ isOpen, open: () => setOpen(true), close: () => setOpen(false) }}>{children}</ModalContext.Provider> }
export function useModal() { const value = useContext(ModalContext); if (!value) throw new Error('useModal must be used inside ModalProvider'); return value }
