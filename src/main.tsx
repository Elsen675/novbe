import { createRoot } from 'react-dom/client'
import { GAME_NAME } from './config'
createRoot(document.getElementById('root')!).render(<h1>{GAME_NAME}</h1>)
