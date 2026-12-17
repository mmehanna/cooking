import { of } from 'rxjs';
import { FamilyManagementComponent } from './family-management.component';
import { FamilyModel } from '../../_clients/models/FamilyModel';

describe('FamilyManagementComponent - family permissions', () => {
  const currentUserId = 'current-user-id';
  const currentUser = { id: currentUserId, email: 'current@example.com', name: 'Current User' };

  const ownedFamily: FamilyModel = {
    id: 'owned-family',
    name: 'Owned family',
    ownerUserId: currentUserId,
  };
  const adminFamily: FamilyModel = {
    id: 'admin-family',
    name: 'Admin family',
    ownerUserId: 'other-owner-id',
    users: [{ user: currentUser, role: 'admin' }],
  };
  const memberFamily: FamilyModel = {
    id: 'member-family',
    name: 'Member family',
    ownerUserId: 'another-owner-id',
    users: [{ user: currentUser, role: 'member' }],
  };

  let component: FamilyManagementComponent;
  let familyService: any;

  beforeEach(() => {
    familyService = jasmine.createSpyObj('FamilyService', ['getUserFamilies']);
    const authService = { getUserId: () => currentUserId };
    component = new FamilyManagementComponent(
      familyService,
      {} as any,
      {} as any,
      authService as any,
      {} as any,
      {} as any,
    );
  });

  it('allows invitations only for families owned or administered by the current user', () => {
    component.families = [ownedFamily, adminFamily, memberFamily];

    expect(component.invitableFamilies.map(family => family.id)).toEqual([
      'owned-family',
      'admin-family',
    ]);
  });

  it('selects the first invitable family instead of a member-only family', () => {
    familyService.getUserFamilies.and.returnValue(of([memberFamily, adminFamily]));
    component.selectedFamilyId = memberFamily.id;

    component.loadFamilies();

    expect(component.familiesLoaded).toBeTrue();
    expect(component.selectedFamilyId).toBe(adminFamily.id);
  });

  it('clears the invitation selection for a user who is only a member', () => {
    familyService.getUserFamilies.and.returnValue(of([memberFamily]));
    component.selectedFamilyId = memberFamily.id;

    component.loadFamilies();

    expect(component.invitableFamilies).toEqual([]);
    expect(component.selectedFamilyId).toBeNull();
  });
});
