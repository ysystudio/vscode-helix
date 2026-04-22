import * as vscode from 'vscode';

import { actions } from './actions';
import { escapeHandler } from './escape_handler';
import { HelixState } from './helix_state_types';
import {
  clearPendingInsertJjEscape,
  flushPendingInsertJjEscape,
  forwardType,
  isInsertJjEscapeEnabled,
  markPendingInsertJjEscape,
} from './insert_jj';
import { Mode } from './modes_types';
import { ParseKeysStatus } from './parse_keys_types';

export function typeHandler(helixState: HelixState, char: string): void {
  if (helixState.mode === Mode.Insert) {
    void handleInsertModeType(helixState, char).catch((error) => {
      console.error(error);
    });
    return;
  }

  if (helixState.mode === Mode.SearchInProgress || helixState.mode === Mode.Select) {
    helixState.searchState.addChar(helixState, char);
    return;
  }
  if (helixState.mode == Mode.CommandlineInProgress){
    helixState.commandLine.addChar(helixState, char);
    return;
  }
  const editor = vscode.window.activeTextEditor;
  if (!editor) return;

  // Handle number prefixes
  if (/[0-9]/.test(char) && helixState.keysPressed.length === 0) {
    helixState.numbersPressed.push(char);
    return;
  }

  helixState.keysPressed.push(char);

  try {
    let could = false;
    for (const action of actions) {
      const result = action(helixState, helixState.keysPressed, editor);

      if (result === ParseKeysStatus.YES) {
        helixState.keysPressed = [];
        break;
      } else if (result === ParseKeysStatus.MORE_INPUT) {
        could = true;
      }
    }

    if (!could) {
      helixState.keysPressed = [];
      helixState.numbersPressed = [];
    }
  } catch (error) {
    console.error(error);
  }
}

async function handleInsertModeType(helixState: HelixState, char: string): Promise<void> {
  if (!isInsertJjEscapeEnabled()) {
    await flushPendingInsertJjEscape(helixState);
    await forwardType(char);
    return;
  }

  if (char === 'j') {
    if (helixState.insertModeState.hasPendingJjEscape) {
      clearPendingInsertJjEscape(helixState);
      await escapeHandler(helixState);
      return;
    }

    markPendingInsertJjEscape(helixState);
    return;
  }

  await flushPendingInsertJjEscape(helixState);
  await forwardType(char);
}
