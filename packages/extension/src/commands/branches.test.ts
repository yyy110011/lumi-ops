import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockRegisterCommand = vi.fn();
const mockUpdateBranches = vi.fn();
const mockGetCurrentBranch = vi.fn();
const mockListWorktrees = vi.fn();
const mockListBranches = vi.fn();
const mockListRemoteBranches = vi.fn();
const mockFetchRemote = vi.fn();

vi.mock('vscode', () => ({
  commands: {
    registerCommand: (...args: any[]) => {
      mockRegisterCommand(...args);
      return { dispose: vi.fn() };
    },
  },
}));

vi.mock('@lumi-ops/cli', () => ({
  GitUtils: vi.fn().mockImplementation(() => ({
    getCurrentBranch: mockGetCurrentBranch,
    listWorktrees: mockListWorktrees,
    listBranches: mockListBranches,
    listRemoteBranches: mockListRemoteBranches,
    fetchRemote: mockFetchRemote,
  })),
}));

import { registerBranchCommands } from './branches';

function getHandler(): (...args: any[]) => Promise<void> {
  const mockContext = { subscriptions: [] } as any;
  const mockDeps = {
    rootPath: '/repo',
    creatorProvider: { updateBranches: mockUpdateBranches },
  } as any;
  registerBranchCommands(mockContext, mockDeps);
  const call = mockRegisterCommand.mock.calls.find((c: any[]) => c[0] === 'lumi-ops.getBranches');
  return call![1];
}

describe('registerBranchCommands', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCurrentBranch.mockResolvedValue('main');
    mockListWorktrees.mockResolvedValue([]);
    mockListBranches.mockResolvedValue(['main', 'feat/local']);
    mockListRemoteBranches.mockResolvedValue(['origin/main', 'origin/feat/remote']);
    mockFetchRemote.mockResolvedValue(undefined);
  });

  it('does not fetch remotes on a normal getBranches call', async () => {
    const handler = getHandler();
    await handler('/repo');

    expect(mockFetchRemote).not.toHaveBeenCalled();
    expect(mockUpdateBranches).toHaveBeenCalled();
    const branches = mockUpdateBranches.mock.calls[0][0];
    expect(branches).toEqual(expect.arrayContaining([
      { name: 'feat/local', isRemote: false },
      { name: 'feat/remote', isRemote: true },
    ]));
  });

  it('fetches only origin when an explicit refresh requests fetch', async () => {
    const handler = getHandler();
    await handler({ repoRoot: '/repo', fetch: true });

    expect(mockFetchRemote).toHaveBeenCalledTimes(1);
    expect(mockFetchRemote).toHaveBeenCalledWith('origin');
  });
});
