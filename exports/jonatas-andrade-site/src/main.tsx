import React from 'react'
import ReactDOM from 'react-dom/client'
import { JonatasSite } from './components/JonatasSite'
import './styles/base.css'
import './styles/jonatas.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><JonatasSite /></React.StrictMode>,
)
