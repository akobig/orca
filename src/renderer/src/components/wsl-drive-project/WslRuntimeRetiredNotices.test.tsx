// @vitest-environment happy-dom

import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useAppStore } from '@/store'
import { getDefaultSettings } from '../../../../shared/orca-profiles/constants'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { GlobalSettings } from '../../../../shared/settings/global-settings-types'
import WslRuntimeRetiredNotices from './WslRuntimeRetiredNotices'

const toastInfo = vi.hoisted(() => vi.fn())
vi.mock('sonner', () => ({ toast: { info: toastInfo, error: vi.fn() } }))

const repo: Repo = {
  id: 'cloned',
  path: 'C:\\code\\app',
  displayName: 'app',
  badgeColor: '#000',
  addedAt: 1
}
let updateSettings: ReturnType<typeof vi.fn<(updates: Partial<GlobalSettings>) => Promise<void>>>

beforeEach(() => {
  toastInfo.mockReset()
  updateSettings = vi.fn<(updates: Partial<GlobalSettings>) => Promise<void>>(async () => {})
  vi.stubGlobal('api', { runtimeEnvironments: { wslHosts: {} } })
  useAppStore.setState({
    settings: {
      ...getDefaultSettings('/tmp/fixture-home'),
      localWindowsRuntimeDefault: { kind: 'wsl', distro: 'Ubuntu' },
      // Queued by main, whichever path added the repo (here a clone the renderer didn't start).
      wslRuntimeRetiredNoticeRepoIds: ['cloned']
    },
    repos: [],
    runtimeEnvironments: [
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the notice reads only id and orcadDeployment.
      {
        id: 'env-ubuntu',
        orcadDeployment: { kind: 'wsl', distro: 'Ubuntu', localPort: 1, remotePort: 2 }
      } as never
    ],
    wslHostsAcceptNewWork: true,
    wslHostServerFiles: 'present',
    updateSettings
  })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('shows a queued notice once its repo arrives, offers the host folder, and drops the id', () => {
  render(<WslRuntimeRetiredNotices />)
  expect(toastInfo).not.toHaveBeenCalled()

  act(() => useAppStore.setState({ repos: [repo] }))
  expect(toastInfo).toHaveBeenCalledTimes(1)
  expect(toastInfo.mock.calls[0][1].action.label).toBe('Keep on C:\\, run agents in Ubuntu')
  expect(updateSettings).toHaveBeenCalledWith({ wslRuntimeRetiredNoticeRepoIds: [] })
})
