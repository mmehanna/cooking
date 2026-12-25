import { Injectable } from "@angular/core";
import { INLINE_LOAD_ERROR } from "./interceptor.client";
import { HttpClient, HttpContext } from "@angular/common/http";
import { Observable } from "rxjs";
import { FamilyModel } from "./models/FamilyModel";
import { FamilyWeekPlatesModel } from "./models/FamilyWeekPlatesModel";
import { SharedPlateModel } from "./models/SharedPlateModel";
import { SharePlateDto, BatchSharePlateDto } from "./models/SharePlateDto";
import { CreateFamilyDto } from "./models/CreateFamilyDto";
import { InviteFamilyMemberDto } from "./models/InviteFamilyMemberDto";
import { API_BASE_URL } from "./api-url";

@Injectable({ providedIn: 'root' })
export class FamilyClient {
  private apiUrl = API_BASE_URL;

  constructor(private httpClient: HttpClient) { }

  public createFamily(createFamilyDto: CreateFamilyDto): Observable<FamilyModel> {
    return this.httpClient.post<FamilyModel>(`${this.apiUrl}/family`, createFamilyDto);
  }

  public getFamilyById(familyId: string): Observable<FamilyModel> {
    return this.httpClient.get<FamilyModel>(`${this.apiUrl}/family/${familyId}`);
  }

  public getFamilyWeekPlates(familyId: string, weekStartDate: string, inlineError = false): Observable<FamilyWeekPlatesModel> {
    return this.httpClient.get<FamilyWeekPlatesModel>(
      `${this.apiUrl}/family/${familyId}/plates-for-week?weekStartDate=${weekStartDate}`,
      { context: new HttpContext().set(INLINE_LOAD_ERROR, inlineError) }
    );
  }

  public getMyChefWeekPlates(weekStartDate: string): Observable<FamilyWeekPlatesModel> {
    return this.httpClient.get<FamilyWeekPlatesModel>(
      `${this.apiUrl}/family/my-chef-week-plates?weekStartDate=${weekStartDate}`
    );
  }

  public publishWeek(weekStartDate: string): Observable<any> {
    return this.httpClient.post(`${this.apiUrl}/family/publish-week?weekStartDate=${weekStartDate}`, {});
  }

  public unpublishWeek(weekStartDate: string): Observable<any> {
    return this.httpClient.post(`${this.apiUrl}/family/unpublish-week?weekStartDate=${weekStartDate}`, {});
  }

  public getWeekPublishStatus(weekStartDate: string): Observable<{ weekStartDate: string; isPublished: boolean; publishedAt: string | null }> {
    return this.httpClient.get<{ weekStartDate: string; isPublished: boolean; publishedAt: string | null }>(
      `${this.apiUrl}/family/week-publish-status?weekStartDate=${weekStartDate}`
    );
  }

  public getUserFamilies(): Observable<FamilyModel[]> {
    return this.httpClient.get<FamilyModel[]>(`${this.apiUrl}/family`);
  }

  public inviteToFamily(familyId: string, inviteFamilyMemberDto: InviteFamilyMemberDto): Observable<any> {
    return this.httpClient.post(`${this.apiUrl}/family/${familyId}/invite`, inviteFamilyMemberDto);
  }

  public sharePlate(sharePlateDto: SharePlateDto): Observable<any> {
    return this.httpClient.post(`${this.apiUrl}/family/share-plate`, sharePlateDto);
  }

  public batchSharePlate(batchSharePlateDto: BatchSharePlateDto): Observable<any> {
    return this.httpClient.post(`${this.apiUrl}/family/batch-share-plate`, batchSharePlateDto);
  }

  public unsharePlate(shareAccessId: string): Observable<any> {
    return this.httpClient.delete(`${this.apiUrl}/family/shared-plate/${shareAccessId}`);
  }

  public batchUnsharePlates(shareAccessIds: string[]): Observable<any> {
    return this.httpClient.post(`${this.apiUrl}/family/batch-unshare-plates`, { shareAccessIds });
  }

  public getSharedPlatesWithUser(): Observable<SharedPlateModel[]> {
    return this.httpClient.get<SharedPlateModel[]>(`${this.apiUrl}/family/shared-with-me`);
  }

  public getSharedPlatesByUser(): Observable<SharedPlateModel[]> {
    return this.httpClient.get<SharedPlateModel[]>(`${this.apiUrl}/family/shared-by-me`);
  }

  public removeMember(familyId: string, memberId: string): Observable<any> {
    return this.httpClient.delete(`${this.apiUrl}/family/${familyId}/remove-member/${memberId}`);
  }

  public deleteFamily(familyId: string): Observable<any> {
    return this.httpClient.delete(`${this.apiUrl}/family/${familyId}`);
  }
}