export interface User {
  user_id: number
  email: string
  token: string
}

export interface Category {
  id: number
  name: string
  color: string
  is_system: boolean
}

export interface ReminderResponse {
  id: number
  reminder_at: string
  active: boolean
}

export interface Entry {
  id: number
  title: string
  content: string
  created_at: string
  updated_at: string
  category_id: number | null
  category_name: string | null
  template_id: number | null
  reminders: ReminderResponse[]
}

export interface Template {
  id: number
  name: string
  content_template: string
  is_system: boolean
}

export interface CreateEntryRequest {
  title: string
  content: string
  category_id?: number
  template_id?: number
}

export interface UpdateEntryRequest {
  title: string
  content: string
  category_id?: number
}

