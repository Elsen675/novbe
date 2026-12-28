import type { ComponentType } from 'react'
import type { ToolId } from '../store/game'
import { Accounts } from './Accounts'
import { Edr } from './Edr'
import { Firewall } from './Firewall'
import { MailTool } from './MailTool'
import { NetMap } from './NetMap'
import { Notebook } from './Notebook'
import { Phone } from './Phone'
import { Reputation } from './Reputation'
import { Siem } from './Siem'
import { Tickets } from './Tickets'

export const TOOL_VIEWS: Partial<Record<ToolId, ComponentType>> = { tickets: Tickets, siem: Siem, edr: Edr, firewall: Firewall, mail: MailTool, accounts: Accounts, map: NetMap, rep: Reputation, phone: Phone, notebook: Notebook }
