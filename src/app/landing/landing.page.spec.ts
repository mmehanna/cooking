import { of } from 'rxjs';
import { LandingPage } from './landing.page';
import { FamilyModel } from '../_clients/models/FamilyModel';
import { FamilyWeekPlatesModel } from '../_clients/models/FamilyWeekPlatesModel';

describe('LandingPage - chef selection', () => {
  const families: FamilyModel[] = [
    {
      id: 'family-1',
      name: 'First family',
      ownerUserId: 'chef-1',
      owner: { id: 'chef-1', email: 'chef1@example.com', name: '' },
    },
    {
      id: 'family-2',
      name: 'Second family',
      ownerUserId: 'chef-2',
      owner: { id: 'chef-2', email: 'chef2@example.com', name: '' },
    },
  ];

  let component: LandingPage;
  let familyClient: any;

  beforeEach(() => {
    familyClient = jasmine.createSpyObj('FamilyClient', ['getFamilyWeekPlates']);
    component = new LandingPage(
      {} as any,
      {} as any,
      {} as any,
      familyClient,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );
    component.chefFamilies = families;
    component.weekStartDate = '2026-12-15';
  });

  it('loads the weekly plates of the selected second chef', async () => {
    const response: FamilyWeekPlatesModel = {
      familyId: 'family-2',
      weekStartDate: '2026-12-15',
      members: [{
        userId: 'chef-2',
        name: 'Second chef',
        dates: [{
          date: '2026-12-15',
          plates: [{ id: 'plate-2', label: 'Curry de pois chiches', mealType: 'dinner' }],
        }],
      }],
    };
    familyClient.getFamilyWeekPlates.and.returnValue(of(response));
    component.selectedChefFamilyId = 'family-2';

    await component.loadChefPlatesForWeek();

    expect(familyClient.getFamilyWeekPlates).toHaveBeenCalledWith('family-2', '2026-12-15');
    expect(component.chefPlateForWeek[0].plates[0].label).toBe('Curry de pois chiches');
  });

  it('updates the selected chef and reloads the corresponding week', async () => {
    spyOn(component, 'loadChefPlatesForWeek').and.resolveTo();

    await component.selectChef('family-2');

    expect(component.selectedChefFamilyId).toBe('family-2');
    expect(component.chefName).toBe('chef2@example.com');
    expect(component.loadChefPlatesForWeek).toHaveBeenCalled();
  });
});
