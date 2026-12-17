import { AuthContext } from '../context/Auth'

/**
 * Stands in for a staff member who is signed in, for tests that open the admin workspace
 * on its own. `roles` defaults to an administrator, who can open every section.
 */
export function AsStaff({ roles = ['administrator'], children }) {
  const value = {
    accountsOpen: false,
    status: 'ready',
    user: { id: 'test-staff', name: 'Test administrator', roles },
    endedBecause: '',
    storageMessage: '',
    signOut: async () => {},
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
