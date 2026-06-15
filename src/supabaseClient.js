import { createClient } from '@supabase/supabase-js'

// You will get these two URLs for free when you click "New Project" on supabase.com
const supabaseUrl = 'https://maddszwyrdnjcdlaieas.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1hZGRzend5cmRuamNkbGFpZWFzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIxODMzMDEsImV4cCI6MjA4Nzc1OTMwMX0.iKbjq72RM532FGHnbJtd281GpZMG8YRwJDW7yhsqcoQ'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)