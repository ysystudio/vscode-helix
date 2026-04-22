import * as vscode from 'vscode';

import { HelixState } from './helix_state_types';

const INSERT_JJ_ESCAPE_CHAR = 'j';
const DEFAULT_INSERT_JJ_ESCAPE_TIMEOUT_MS = 250;

export function isInsertJjEscapeEnabled(): boolean {
  return vscode.workspace.getConfiguration('helixKeymap').get<boolean>('insertJjEscape', false);
}

export function getInsertJjEscapeTimeoutMs(): number {
  const configuredTimeout = vscode.workspace
    .getConfiguration('helixKeymap')
    .get<number>('insertJjEscapeTimeoutMs', DEFAULT_INSERT_JJ_ESCAPE_TIMEOUT_MS);

  if (!configuredTimeout || configuredTimeout < 1) {
    return DEFAULT_INSERT_JJ_ESCAPE_TIMEOUT_MS;
  }

  return configuredTimeout;
}

export async function forwardType(text: string): Promise<void> {
  if (!text) {
    return;
  }

  await vscode.commands.executeCommand('default:type', { text });
}

export function clearPendingInsertJjEscape(helixState: HelixState): void {
  if (helixState.insertModeState.pendingJjEscapeTimeout) {
    clearTimeout(helixState.insertModeState.pendingJjEscapeTimeout as ReturnType<typeof setTimeout>);
  }

  helixState.insertModeState.pendingJjEscapeTimeout = undefined;
  helixState.insertModeState.hasPendingJjEscape = false;
}

export async function flushPendingInsertJjEscape(helixState: HelixState): Promise<void> {
  if (!helixState.insertModeState.hasPendingJjEscape) {
    return;
  }

  clearPendingInsertJjEscape(helixState);
  await forwardType(INSERT_JJ_ESCAPE_CHAR);
}

export function markPendingInsertJjEscape(helixState: HelixState): void {
  clearPendingInsertJjEscape(helixState);
  helixState.insertModeState.hasPendingJjEscape = true;
  helixState.insertModeState.pendingJjEscapeTimeout = setTimeout(() => {
    void flushPendingInsertJjEscape(helixState);
  }, getInsertJjEscapeTimeoutMs());
}