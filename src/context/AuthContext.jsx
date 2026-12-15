import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null) // row from public.users (has role)
  const [loading, setLoading] = useState(true)

  async function loadProfile(user) {
    if (!user) {
      setProfile(null)
      return null
    }
    const { data } = await supabase.from('users').select('*').eq('user_id', user.id).single()
    setProfile(data)
    return data
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await loadProfile(data.session?.user)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      setTimeout(() => loadProfile(s?.user), 0)
    })
    return () => subscription.unsubscribe()
  }, [])

  async function register(name, email, password) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    })
    if (error) throw error
    return data
  }

  async function login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return await loadProfile(data.user)
  }

  async function logout() {
    await supabase.auth.signOut()
    setProfile(null)
  }

  return (
    <AuthContext.Provider value={{ session, profile, loading, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
