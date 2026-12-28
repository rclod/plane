/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { vi } from "vitest";
import { mermaid } from "../../i18n/src/locales/en/editor.json";

vi.mock("@plane/i18n", () => ({
  useTranslation: () => ({
    t: (key: string) => mermaid[key.split(".")[1] as keyof typeof mermaid] ?? key,
  }),
}));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
