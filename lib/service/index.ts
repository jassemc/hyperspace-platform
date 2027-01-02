"use server";
import type { RequestParams } from "@hscowork/service-generator/runtime";
import "server-only";
import { hsService } from "./api";
import type {
  AnalyticsCollectionParams,
  AnalyticsDayPassesParams,
  AnalyticsExpensesParams,
  AnalyticsIncomeParams,
  AnalyticsMembershipMovementParams,
  AnalyticsMembershipsParams,
  AnalyticsOccupancyParams,
  AnalyticsOpenSpaceParams,
  AnalyticsOpportunitiesParams,
  AnalyticsQuietMembersParams,
  AnalyticsReceivedParams,
  AnalyticsRevenueParams,
  AnalyticsRoomTypesParams,
  AnalyticsRunningCostsParams,
  AnalyticsTrialDaysParams,
  BookingCountsParams,
  BookingQuoteRequestDto,
  BringBackBookingDto,
  CancelBookingDto,
  ChangePlanDto,
  ChangePriceDto,
  ChangeVisitPersonDto,
  ChargeCountsParams,
  CheckOutDto,
  CompanyStatsParams,
  ComparedDayPassesParams,
  ComparedIncomeParams,
  ComparedMembershipMovementParams,
  ComparedOpportunitiesParams,
  ComparedRunningCostsParams,
  ConfirmBookingDto,
  CoverableBookingsQueryDto,
  CreateAmenityDto,
  CreateAssignmentDto,
  CreateBookingDto,
  CreateBookingRequestDto,
  CreateChargeDto,
  CreateCheckinDto,
  CreateCompanyDto,
  CreateContactRequestDto,
  CreateDiscountDto,
  CreateExpenseCategoryDto,
  CreateExpenseDto,
  CreateExtraDto,
  CreateInvoiceDto,
  CreateLocationDto,
  CreateMemberDto,
  CreateMembershipDto,
  CreateMembershipPauseDto,
  CreateOpportunityDto,
  CreatePaymentDto,
  CreatePlanCategoryDto,
  CreatePlanDto,
  CreatePlanRequestDto,
  CreateRefundDto,
  CreateResourceDto,
  CreateResourceHoldDto,
  CreateResourceRateDto,
  CreateResourceTypeDto,
  CreateRoomBlockDto,
  CreateTicketDto,
  CreateVouchersDto,
  EndAssignmentDto,
  ExpenseStatsParams,
  FileDto,
  GetBookingCalendarParams,
  GetBookingStatsParams,
  GetCorrectionTermsParams,
  GetCreditBalancesParams,
  GetExpectedTodayParams,
  GetOccupancyParams,
  GetResourceAvailabilityParams,
  GetSeatsParams,
  GetTicketReportParams,
  GetVisitHistoryParams,
  GivenDiscountDto,
  GrantCreditDto,
  InvoiceCountsParams,
  InvoiceToTicketDto,
  ListAmenitiesParams,
  ListAssignmentsParams,
  ListBookingsParams,
  ListChargesParams,
  ListCheckinsParams,
  ListCompaniesParams,
  ListCreditsParams,
  ListDiscountsParams,
  ListExpenseCategoriesParams,
  ListExpensesParams,
  ListExtrasParams,
  ListInvoicesParams,
  ListLocationsParams,
  ListMembersParams,
  ListMembershipsParams,
  ListOpportunitiesParams,
  ListPaymentsParams,
  ListPlanCategoriesParams,
  ListPlansParams,
  ListResourceHoldsParams,
  ListResourceRatesParams,
  ListResourceTypesParams,
  ListResourcesParams,
  ListRoomBlocksParams,
  ListVouchersParams,
  ListWithholdingsParams,
  MemberStatsParams,
  MembershipStatsParams,
  OnboardLeadDto,
  OnboardingQuoteDto,
  OpportunityStatsParams,
  PaymentStatsParams,
  PublicListPlansParams,
  PublicListResourcesParams,
  PublicResourceAvailabilityParams,
  QuoteDocumentDto,
  QuoteMembershipDto,
  RefundTicketDto,
  RelocateAssignmentDto,
  ResourceCountsParams,
  ResumeMembershipDto,
  ReturnDepositDto,
  SetArrivalDto,
  SetBookingCreditsDto,
  TicketToInvoiceDto,
  UpdateAmenityDto,
  UpdateBookingDto,
  UpdateBusinessSettingsDto,
  UpdateChargeDto,
  UpdateCheckinDto,
  UpdateCompanyDto,
  UpdateCreditDto,
  UpdateDiscountDto,
  UpdateExpenseCategoryDto,
  UpdateExpenseDto,
  UpdateExtraDto,
  UpdateLocationDto,
  UpdateMemberCompanyDto,
  UpdateMemberDto,
  UpdateMemberStatusDto,
  UpdateMembershipDto,
  UpdateOpportunityDto,
  UpdatePaymentDto,
  UpdatePlanCategoryDto,
  UpdatePlanDto,
  UpdateResourceDto,
  UpdateResourceHoldDto,
  UpdateResourceRateDto,
  UpdateResourceTypeDto,
  UpdateRoomBlockDto,
} from "./HsService";

export async function getMe(params?: RequestParams) {
  return hsService.api.getMe(params);
}

export async function getListLocations(query: ListLocationsParams, params?: RequestParams) {
  return hsService.api.listLocations(query, params);
}

export async function createLocation(data: CreateLocationDto, params?: RequestParams) {
  return hsService.api.createLocation(data, params);
}

export async function getLocation(id: string, params?: RequestParams) {
  return hsService.api.getLocation(id, params);
}

export async function updateLocation(id: string, data: UpdateLocationDto, params?: RequestParams) {
  return hsService.api.updateLocation(id, data, params);
}

export async function getBusinessSettings(params?: RequestParams) {
  return hsService.api.getBusinessSettings(params);
}

export async function updateBusinessSettings(data: UpdateBusinessSettingsDto, params?: RequestParams) {
  return hsService.api.updateBusinessSettings(data, params);
}

export async function getListCompanies(query: ListCompaniesParams, params?: RequestParams) {
  return hsService.api.listCompanies(query, params);
}

export async function createCompany(data: CreateCompanyDto, params?: RequestParams) {
  return hsService.api.createCompany(data, params);
}

export async function getCompanyStats(query: CompanyStatsParams, params?: RequestParams) {
  return hsService.api.companyStats(query, params);
}

export async function updateCompany(id: string, data: UpdateCompanyDto, params?: RequestParams) {
  return hsService.api.updateCompany(id, data, params);
}

export async function getCompany(id: string, params?: RequestParams) {
  return hsService.api.getCompany(id, params);
}

export async function getListMembers(query: ListMembersParams, params?: RequestParams) {
  return hsService.api.listMembers(query, params);
}

export async function createMember(data: CreateMemberDto, params?: RequestParams) {
  return hsService.api.createMember(data, params);
}

export async function getMemberStats(query: MemberStatsParams, params?: RequestParams) {
  return hsService.api.memberStats(query, params);
}

export async function updateMember(id: string, data: UpdateMemberDto, params?: RequestParams) {
  return hsService.api.updateMember(id, data, params);
}

export async function getMember(id: string, params?: RequestParams) {
  return hsService.api.getMember(id, params);
}

export async function updateMemberStatus(id: string, data: UpdateMemberStatusDto, params?: RequestParams) {
  return hsService.api.updateMemberStatus(id, data, params);
}

export async function updateMemberCompany(id: string, data: UpdateMemberCompanyDto, params?: RequestParams) {
  return hsService.api.updateMemberCompany(id, data, params);
}

export async function getListPlans(query: ListPlansParams, params?: RequestParams) {
  return hsService.api.listPlans(query, params);
}

export async function createPlan(data: CreatePlanDto, params?: RequestParams) {
  return hsService.api.createPlan(data, params);
}

export async function getPlan(id: string, params?: RequestParams) {
  return hsService.api.getPlan(id, params);
}

export async function updatePlan(id: string, data: UpdatePlanDto, params?: RequestParams) {
  return hsService.api.updatePlan(id, data, params);
}

export async function archivePlan(id: string, params?: RequestParams) {
  return hsService.api.archivePlan(id, params);
}

export async function unarchivePlan(id: string, params?: RequestParams) {
  return hsService.api.unarchivePlan(id, params);
}

export async function getListPlanCategories(query: ListPlanCategoriesParams, params?: RequestParams) {
  return hsService.api.listPlanCategories(query, params);
}

export async function createPlanCategory(data: CreatePlanCategoryDto, params?: RequestParams) {
  return hsService.api.createPlanCategory(data, params);
}

export async function getPlanCategory(id: string, params?: RequestParams) {
  return hsService.api.getPlanCategory(id, params);
}

export async function updatePlanCategory(id: string, data: UpdatePlanCategoryDto, params?: RequestParams) {
  return hsService.api.updatePlanCategory(id, data, params);
}

export async function getListResourceTypes(query: ListResourceTypesParams, params?: RequestParams) {
  return hsService.api.listResourceTypes(query, params);
}

export async function createResourceType(data: CreateResourceTypeDto, params?: RequestParams) {
  return hsService.api.createResourceType(data, params);
}

export async function getResourceType(id: string, params?: RequestParams) {
  return hsService.api.getResourceType(id, params);
}

export async function updateResourceType(id: string, data: UpdateResourceTypeDto, params?: RequestParams) {
  return hsService.api.updateResourceType(id, data, params);
}

export async function getListResources(query: ListResourcesParams, params?: RequestParams) {
  return hsService.api.listResources(query, params);
}

export async function createResource(data: CreateResourceDto, params?: RequestParams) {
  return hsService.api.createResource(data, params);
}

export async function getResourceCounts(query: ResourceCountsParams, params?: RequestParams) {
  return hsService.api.resourceCounts(query, params);
}

export async function getResource(id: string, params?: RequestParams) {
  return hsService.api.getResource(id, params);
}

export async function updateResource(id: string, data: UpdateResourceDto, params?: RequestParams) {
  return hsService.api.updateResource(id, data, params);
}

export async function getResourceStatus(id: string, params?: RequestParams) {
  return hsService.api.getResourceStatus(id, params);
}

export async function uploadResourceImage(id: string, data: FileDto, params?: RequestParams) {
  return hsService.api.uploadResourceImage(id, data, params);
}

export async function deleteResourceImage(id: string, params?: RequestParams) {
  return hsService.api.deleteResourceImage(id, params);
}

export async function getListResourceRates(query: ListResourceRatesParams, params?: RequestParams) {
  return hsService.api.listResourceRates(query, params);
}

export async function createResourceRate(data: CreateResourceRateDto, params?: RequestParams) {
  return hsService.api.createResourceRate(data, params);
}

export async function getResourceRate(id: string, params?: RequestParams) {
  return hsService.api.getResourceRate(id, params);
}

export async function updateResourceRate(id: string, data: UpdateResourceRateDto, params?: RequestParams) {
  return hsService.api.updateResourceRate(id, data, params);
}

export async function getListAmenities(query: ListAmenitiesParams, params?: RequestParams) {
  return hsService.api.listAmenities(query, params);
}

export async function createAmenity(data: CreateAmenityDto, params?: RequestParams) {
  return hsService.api.createAmenity(data, params);
}

export async function getAmenity(id: string, params?: RequestParams) {
  return hsService.api.getAmenity(id, params);
}

export async function updateAmenity(id: string, data: UpdateAmenityDto, params?: RequestParams) {
  return hsService.api.updateAmenity(id, data, params);
}

export async function getListExtras(query: ListExtrasParams, params?: RequestParams) {
  return hsService.api.listExtras(query, params);
}

export async function createExtra(data: CreateExtraDto, params?: RequestParams) {
  return hsService.api.createExtra(data, params);
}

export async function getExtra(id: string, params?: RequestParams) {
  return hsService.api.getExtra(id, params);
}

export async function updateExtra(id: string, data: UpdateExtraDto, params?: RequestParams) {
  return hsService.api.updateExtra(id, data, params);
}

export async function getListDiscounts(query: ListDiscountsParams, params?: RequestParams) {
  return hsService.api.listDiscounts(query, params);
}

export async function createDiscount(data: CreateDiscountDto, params?: RequestParams) {
  return hsService.api.createDiscount(data, params);
}

export async function getDiscount(id: string, params?: RequestParams) {
  return hsService.api.getDiscount(id, params);
}

export async function updateDiscount(id: string, data: UpdateDiscountDto, params?: RequestParams) {
  return hsService.api.updateDiscount(id, data, params);
}

export async function archiveDiscount(id: string, params?: RequestParams) {
  return hsService.api.archiveDiscount(id, params);
}

export async function getListVouchers(query: ListVouchersParams, params?: RequestParams) {
  return hsService.api.listVouchers(query, params);
}

export async function createVouchers(data: CreateVouchersDto, params?: RequestParams) {
  return hsService.api.createVouchers(data, params);
}

export async function cancelVoucher(id: string, params?: RequestParams) {
  return hsService.api.cancelVoucher(id, params);
}

export async function getLookUpDiscountCode(code: string, params?: RequestParams) {
  return hsService.api.lookUpDiscountCode(code, params);
}

export async function getListCharges(query: ListChargesParams, params?: RequestParams) {
  return hsService.api.listCharges(query, params);
}

export async function createCharge(data: CreateChargeDto, params?: RequestParams) {
  return hsService.api.createCharge(data, params);
}

export async function getChargeCounts(query: ChargeCountsParams, params?: RequestParams) {
  return hsService.api.chargeCounts(query, params);
}

export async function getChargeStats(params?: RequestParams) {
  return hsService.api.chargeStats(params);
}

export async function updateCharge(id: string, data: UpdateChargeDto, params?: RequestParams) {
  return hsService.api.updateCharge(id, data, params);
}

export async function deleteCharge(id: string, params?: RequestParams) {
  return hsService.api.deleteCharge(id, params);
}

export async function getListInvoices(query: ListInvoicesParams, params?: RequestParams) {
  return hsService.api.listInvoices(query, params);
}

export async function createInvoice(data: CreateInvoiceDto, params?: RequestParams) {
  return hsService.api.createInvoice(data, params);
}

export async function getInvoiceCounts(query: InvoiceCountsParams, params?: RequestParams) {
  return hsService.api.invoiceCounts(query, params);
}

export async function getInvoiceStats(params?: RequestParams) {
  return hsService.api.invoiceStats(params);
}

export async function getDownloadInvoicePdf(id: string, params?: RequestParams) {
  return hsService.api.downloadInvoicePdf(id, params);
}

export async function getInvoice(id: string, params?: RequestParams) {
  return hsService.api.getInvoice(id, params);
}

export async function deleteDraftInvoice(id: string, params?: RequestParams) {
  return hsService.api.deleteDraftInvoice(id, params);
}

export async function quoteDocument(data: QuoteDocumentDto, params?: RequestParams) {
  return hsService.api.quoteDocument(data, params);
}

export async function issueInvoice(id: string, params?: RequestParams) {
  return hsService.api.issueInvoice(id, params);
}

export async function voidInvoice(id: string, params?: RequestParams) {
  return hsService.api.voidInvoice(id, params);
}

export async function invoiceToTicket(id: string, data: InvoiceToTicketDto, params?: RequestParams) {
  return hsService.api.invoiceToTicket(id, data, params);
}

export async function recordPayment(id: string, data: CreatePaymentDto, params?: RequestParams) {
  return hsService.api.recordPayment(id, data, params);
}

export async function recordRefund(id: string, data: CreateRefundDto, params?: RequestParams) {
  return hsService.api.recordRefund(id, data, params);
}

export async function getListPayments(query: ListPaymentsParams, params?: RequestParams) {
  return hsService.api.listPayments(query, params);
}

export async function getPaymentStats(query: PaymentStatsParams, params?: RequestParams) {
  return hsService.api.paymentStats(query, params);
}

export async function getListWithholdings(query: ListWithholdingsParams, params?: RequestParams) {
  return hsService.api.listWithholdings(query, params);
}

export async function updatePayment(id: string, data: UpdatePaymentDto, params?: RequestParams) {
  return hsService.api.updatePayment(id, data, params);
}

export async function deletePayment(id: string, params?: RequestParams) {
  return hsService.api.deletePayment(id, params);
}

export async function getTicketReport(query: GetTicketReportParams, params?: RequestParams) {
  return hsService.api.getTicketReport(query, params);
}

export async function createTicket(data: CreateTicketDto, params?: RequestParams) {
  return hsService.api.createTicket(data, params);
}

export async function refundTicket(id: string, data: RefundTicketDto, params?: RequestParams) {
  return hsService.api.refundTicket(id, data, params);
}

export async function ticketToInvoice(id: string, data: TicketToInvoiceDto, params?: RequestParams) {
  return hsService.api.ticketToInvoice(id, data, params);
}

export async function getListCredits(query: ListCreditsParams, params?: RequestParams) {
  return hsService.api.listCredits(query, params);
}

export async function grantCredit(data: GrantCreditDto, params?: RequestParams) {
  return hsService.api.grantCredit(data, params);
}

export async function getCreditBalances(query: GetCreditBalancesParams, params?: RequestParams) {
  return hsService.api.getCreditBalances(query, params);
}

export async function getListCreditTypes(params?: RequestParams) {
  return hsService.api.listCreditTypes(params);
}

export async function getCredit(id: string, params?: RequestParams) {
  return hsService.api.getCredit(id, params);
}

export async function updateCredit(id: string, data: UpdateCreditDto, params?: RequestParams) {
  return hsService.api.updateCredit(id, data, params);
}

export async function deleteCredit(id: string, params?: RequestParams) {
  return hsService.api.deleteCredit(id, params);
}

export async function getListMemberships(query: ListMembershipsParams, params?: RequestParams) {
  return hsService.api.listMemberships(query, params);
}

export async function createMembership(data: CreateMembershipDto, params?: RequestParams) {
  return hsService.api.createMembership(data, params);
}

export async function getMembershipStats(query: MembershipStatsParams, params?: RequestParams) {
  return hsService.api.membershipStats(query, params);
}

export async function getMembership(id: string, params?: RequestParams) {
  return hsService.api.getMembership(id, params);
}

export async function updateMembership(id: string, data: UpdateMembershipDto, params?: RequestParams) {
  return hsService.api.updateMembership(id, data, params);
}

export async function changeMembershipPlan(id: string, data: ChangePlanDto, params?: RequestParams) {
  return hsService.api.changeMembershipPlan(id, data, params);
}

export async function dropMembershipPlanChange(id: string, params?: RequestParams) {
  return hsService.api.dropMembershipPlanChange(id, params);
}

export async function previewMembershipPlanChange(id: string, data: ChangePlanDto, params?: RequestParams) {
  return hsService.api.previewMembershipPlanChange(id, data, params);
}

export async function changeMembershipPrice(id: string, data: ChangePriceDto, params?: RequestParams) {
  return hsService.api.changeMembershipPrice(id, data, params);
}

export async function previewMembershipPriceChange(id: string, data: ChangePriceDto, params?: RequestParams) {
  return hsService.api.previewMembershipPriceChange(id, data, params);
}

export async function addMembershipDiscount(id: string, data: GivenDiscountDto, params?: RequestParams) {
  return hsService.api.addMembershipDiscount(id, data, params);
}

export async function previewMembershipDiscount(id: string, data: GivenDiscountDto, params?: RequestParams) {
  return hsService.api.previewMembershipDiscount(id, data, params);
}

export async function removeMembershipDiscount(id: string, rowId: string, params?: RequestParams) {
  return hsService.api.removeMembershipDiscount(id, rowId, params);
}

export async function cancelMembership(id: string, params?: RequestParams) {
  return hsService.api.cancelMembership(id, params);
}

export async function getListMembershipPauses(id: string, params?: RequestParams) {
  return hsService.api.listMembershipPauses(id, params);
}

export async function pauseMembership(id: string, data: CreateMembershipPauseDto, params?: RequestParams) {
  return hsService.api.pauseMembership(id, data, params);
}

export async function resumeMembership(id: string, data: ResumeMembershipDto, params?: RequestParams) {
  return hsService.api.resumeMembership(id, data, params);
}

export async function returnMembershipDeposit(id: string, data: ReturnDepositDto, params?: RequestParams) {
  return hsService.api.returnMembershipDeposit(id, data, params);
}

export async function renewMembership(id: string, params?: RequestParams) {
  return hsService.api.renewMembership(id, params);
}

export async function getListAssignments(query: ListAssignmentsParams, params?: RequestParams) {
  return hsService.api.listAssignments(query, params);
}

export async function createAssignment(data: CreateAssignmentDto, params?: RequestParams) {
  return hsService.api.createAssignment(data, params);
}

export async function endAssignment(id: string, data: EndAssignmentDto, params?: RequestParams) {
  return hsService.api.endAssignment(id, data, params);
}

export async function relocateAssignment(id: string, data: RelocateAssignmentDto, params?: RequestParams) {
  return hsService.api.relocateAssignment(id, data, params);
}

export async function deleteAssignment(id: string, params?: RequestParams) {
  return hsService.api.deleteAssignment(id, params);
}

export async function getListResourceHolds(query: ListResourceHoldsParams, params?: RequestParams) {
  return hsService.api.listResourceHolds(query, params);
}

export async function createResourceHold(data: CreateResourceHoldDto, params?: RequestParams) {
  return hsService.api.createResourceHold(data, params);
}

export async function updateResourceHold(id: string, data: UpdateResourceHoldDto, params?: RequestParams) {
  return hsService.api.updateResourceHold(id, data, params);
}

export async function deleteResourceHold(id: string, params?: RequestParams) {
  return hsService.api.deleteResourceHold(id, params);
}

export async function checkIn(data: CreateCheckinDto, params?: RequestParams) {
  return hsService.api.checkIn(data, params);
}

export async function getListCheckins(query: ListCheckinsParams, params?: RequestParams) {
  return hsService.api.listCheckins(query, params);
}

export async function checkOut(id: string, data: CheckOutDto, params?: RequestParams) {
  return hsService.api.checkOut(id, data, params);
}

export async function getVisitHistory(query: GetVisitHistoryParams, params?: RequestParams) {
  return hsService.api.getVisitHistory(query, params);
}

export async function getCheckoutTerms(id: string, params?: RequestParams) {
  return hsService.api.getCheckoutTerms(id, params);
}

export async function getCorrectionTerms({ id, ...query }: GetCorrectionTermsParams, params?: RequestParams) {
  return hsService.api.getCorrectionTerms({ id, ...query }, params);
}

export async function changeVisitPerson(id: string, data: ChangeVisitPersonDto, params?: RequestParams) {
  return hsService.api.changeVisitPerson(id, data, params);
}

export async function updateCheckin(id: string, data: UpdateCheckinDto, params?: RequestParams) {
  return hsService.api.updateCheckin(id, data, params);
}

export async function deleteCheckin(id: string, params?: RequestParams) {
  return hsService.api.deleteCheckin(id, params);
}

export async function getOccupancy(query: GetOccupancyParams, params?: RequestParams) {
  return hsService.api.getOccupancy(query, params);
}

export async function getSeats(query: GetSeatsParams, params?: RequestParams) {
  return hsService.api.getSeats(query, params);
}

export async function getListBookings(query: ListBookingsParams, params?: RequestParams) {
  return hsService.api.listBookings(query, params);
}

export async function createBooking(data: CreateBookingDto, params?: RequestParams) {
  return hsService.api.createBooking(data, params);
}

export async function getBookingCounts(query: BookingCountsParams, params?: RequestParams) {
  return hsService.api.bookingCounts(query, params);
}

export async function getBookingStats(query: GetBookingStatsParams, params?: RequestParams) {
  return hsService.api.getBookingStats(query, params);
}

export async function getBookingCalendar(query: GetBookingCalendarParams, params?: RequestParams) {
  return hsService.api.getBookingCalendar(query, params);
}

export async function getBooking(id: string, params?: RequestParams) {
  return hsService.api.getBooking(id, params);
}

export async function updateBooking(id: string, data: UpdateBookingDto, params?: RequestParams) {
  return hsService.api.updateBooking(id, data, params);
}

export async function validateBooking(data: CreateBookingDto, params?: RequestParams) {
  return hsService.api.validateBooking(data, params);
}

export async function getCreateBookingCreditChoice(data: CreateBookingDto, params?: RequestParams) {
  return hsService.api.getCreateBookingCreditChoice(data, params);
}

export async function getUpdateBookingCreditChoice(id: string, data: UpdateBookingDto, params?: RequestParams) {
  return hsService.api.getUpdateBookingCreditChoice(id, data, params);
}

export async function getConfirmBookingCreditChoice(id: string, data: ConfirmBookingDto, params?: RequestParams) {
  return hsService.api.getConfirmBookingCreditChoice(id, data, params);
}

export async function getBookingCreditOptions(id: string, params?: RequestParams) {
  return hsService.api.getBookingCreditOptions(id, params);
}

export async function setBookingCredits(id: string, data: SetBookingCreditsDto, params?: RequestParams) {
  return hsService.api.setBookingCredits(id, data, params);
}

export async function cancelBooking(id: string, data?: CancelBookingDto, params?: RequestParams) {
  return hsService.api.cancelBooking(id, data, params);
}

export async function setBookingArrival(id: string, data: SetArrivalDto, params?: RequestParams) {
  return hsService.api.setBookingArrival(id, data, params);
}

export async function undoNoShow(id: string, params?: RequestParams) {
  return hsService.api.undoNoShow(id, params);
}

export async function getBringBackPreview(id: string, params?: RequestParams) {
  return hsService.api.getBringBackPreview(id, params);
}

export async function bringBackBooking(id: string, data: BringBackBookingDto, params?: RequestParams) {
  return hsService.api.bringBackBooking(id, data, params);
}

export async function confirmBooking(id: string, data?: ConfirmBookingDto, params?: RequestParams) {
  return hsService.api.confirmBooking(id, data, params);
}

export async function getBookingDetails(id: string, params?: RequestParams) {
  return hsService.api.getBookingDetails(id, params);
}

export async function getResourceAvailability({ id, ...query }: GetResourceAvailabilityParams, params?: RequestParams) {
  return hsService.api.getResourceAvailability({ id, ...query }, params);
}

export async function getListRoomBlocks(query: ListRoomBlocksParams, params?: RequestParams) {
  return hsService.api.listRoomBlocks(query, params);
}

export async function createRoomBlock(data: CreateRoomBlockDto, params?: RequestParams) {
  return hsService.api.createRoomBlock(data, params);
}

export async function updateRoomBlock(id: string, data: UpdateRoomBlockDto, params?: RequestParams) {
  return hsService.api.updateRoomBlock(id, data, params);
}

export async function deleteRoomBlock(id: string, params?: RequestParams) {
  return hsService.api.deleteRoomBlock(id, params);
}

export async function getListOpportunities(query: ListOpportunitiesParams, params?: RequestParams) {
  return hsService.api.listOpportunities(query, params);
}

export async function createOpportunity(data: CreateOpportunityDto, params?: RequestParams) {
  return hsService.api.createOpportunity(data, params);
}

export async function getOpportunityStats(query: OpportunityStatsParams, params?: RequestParams) {
  return hsService.api.opportunityStats(query, params);
}

export async function getOpportunity(id: string, params?: RequestParams) {
  return hsService.api.getOpportunity(id, params);
}

export async function updateOpportunity(id: string, data: UpdateOpportunityDto, params?: RequestParams) {
  return hsService.api.updateOpportunity(id, data, params);
}

export async function onboardLead(data: OnboardLeadDto, params?: RequestParams) {
  return hsService.api.onboardLead(data, params);
}

export async function quoteOnboarding(data: OnboardingQuoteDto, params?: RequestParams) {
  return hsService.api.quoteOnboarding(data, params);
}

export async function quoteMembership(data: QuoteMembershipDto, params?: RequestParams) {
  return hsService.api.quoteMembership(data, params);
}

export async function listCoverableBookings(data: CoverableBookingsQueryDto, params?: RequestParams) {
  return hsService.api.listCoverableBookings(data, params);
}

export async function getListExpenses(query: ListExpensesParams, params?: RequestParams) {
  return hsService.api.listExpenses(query, params);
}

export async function createExpense(data: CreateExpenseDto, params?: RequestParams) {
  return hsService.api.createExpense(data, params);
}

export async function getExpenseStats(query: ExpenseStatsParams, params?: RequestParams) {
  return hsService.api.expenseStats(query, params);
}

export async function updateExpense(id: string, data: UpdateExpenseDto, params?: RequestParams) {
  return hsService.api.updateExpense(id, data, params);
}

export async function deleteExpense(id: string, params?: RequestParams) {
  return hsService.api.deleteExpense(id, params);
}

export async function getListExpenseCategories(query: ListExpenseCategoriesParams, params?: RequestParams) {
  return hsService.api.listExpenseCategories(query, params);
}

export async function createExpenseCategory(data: CreateExpenseCategoryDto, params?: RequestParams) {
  return hsService.api.createExpenseCategory(data, params);
}

export async function getExpenseCategory(id: string, params?: RequestParams) {
  return hsService.api.getExpenseCategory(id, params);
}

export async function updateExpenseCategory(id: string, data: UpdateExpenseCategoryDto, params?: RequestParams) {
  return hsService.api.updateExpenseCategory(id, data, params);
}

export async function getAnalyticsOccupancy(query: AnalyticsOccupancyParams, params?: RequestParams) {
  return hsService.api.analyticsOccupancy(query, params);
}

export async function getAnalyticsRevenue(query: AnalyticsRevenueParams, params?: RequestParams) {
  return hsService.api.analyticsRevenue(query, params);
}

export async function getAnalyticsReceived(query: AnalyticsReceivedParams, params?: RequestParams) {
  return hsService.api.analyticsReceived(query, params);
}

export async function getAnalyticsIncome(query: AnalyticsIncomeParams, params?: RequestParams) {
  return hsService.api.analyticsIncome(query, params);
}

export async function getAnalyticsCollection(query: AnalyticsCollectionParams, params?: RequestParams) {
  return hsService.api.analyticsCollection(query, params);
}

export async function getAnalyticsRunningCosts(query: AnalyticsRunningCostsParams, params?: RequestParams) {
  return hsService.api.analyticsRunningCosts(query, params);
}

export async function getAnalyticsExpenses(query: AnalyticsExpensesParams, params?: RequestParams) {
  return hsService.api.analyticsExpenses(query, params);
}

export async function getAnalyticsMemberships(query: AnalyticsMembershipsParams, params?: RequestParams) {
  return hsService.api.analyticsMemberships(query, params);
}

export async function getAnalyticsMembershipMovement(query: AnalyticsMembershipMovementParams, params?: RequestParams) {
  return hsService.api.analyticsMembershipMovement(query, params);
}

export async function getAnalyticsQuietMembers(query: AnalyticsQuietMembersParams, params?: RequestParams) {
  return hsService.api.analyticsQuietMembers(query, params);
}

export async function getAnalyticsOpportunities(query: AnalyticsOpportunitiesParams, params?: RequestParams) {
  return hsService.api.analyticsOpportunities(query, params);
}

export async function getAnalyticsOpenSpace(query: AnalyticsOpenSpaceParams, params?: RequestParams) {
  return hsService.api.analyticsOpenSpace(query, params);
}

export async function getAnalyticsRoomTypes(query: AnalyticsRoomTypesParams, params?: RequestParams) {
  return hsService.api.analyticsRoomTypes(query, params);
}

export async function getAnalyticsTrialDays(query: AnalyticsTrialDaysParams, params?: RequestParams) {
  return hsService.api.analyticsTrialDays(query, params);
}

export async function getAnalyticsDayPasses(query: AnalyticsDayPassesParams, params?: RequestParams) {
  return hsService.api.analyticsDayPasses(query, params);
}

export async function getComparedRunningCosts(query: ComparedRunningCostsParams, params?: RequestParams) {
  return hsService.api.comparedRunningCosts(query, params);
}

export async function getComparedIncome(query: ComparedIncomeParams, params?: RequestParams) {
  return hsService.api.comparedIncome(query, params);
}

export async function getComparedMembershipMovement(query: ComparedMembershipMovementParams, params?: RequestParams) {
  return hsService.api.comparedMembershipMovement(query, params);
}

export async function getComparedOpportunities(query: ComparedOpportunitiesParams, params?: RequestParams) {
  return hsService.api.comparedOpportunities(query, params);
}

export async function getComparedDayPasses(query: ComparedDayPassesParams, params?: RequestParams) {
  return hsService.api.comparedDayPasses(query, params);
}

export async function getExpectedToday(query: GetExpectedTodayParams, params?: RequestParams) {
  return hsService.api.getExpectedToday(query, params);
}

export async function getWaiting(params?: RequestParams) {
  return hsService.api.getWaiting(params);
}

export async function getPublicListPlans(query: PublicListPlansParams, params?: RequestParams) {
  return hsService.api.publicListPlans(query, params);
}

export async function getPublicListPlanCategories(params?: RequestParams) {
  return hsService.api.publicListPlanCategories(params);
}

export async function getPublicResourceAvailability(
  { id, ...query }: PublicResourceAvailabilityParams,
  params?: RequestParams,
) {
  return hsService.api.publicResourceAvailability({ id, ...query }, params);
}

export async function getPublicListResources(query: PublicListResourcesParams, params?: RequestParams) {
  return hsService.api.publicListResources(query, params);
}

export async function getPublicListResourceTypes(params?: RequestParams) {
  return hsService.api.publicListResourceTypes(params);
}

export async function publicQuoteBookingRequest(data: BookingQuoteRequestDto, params?: RequestParams) {
  return hsService.api.publicQuoteBookingRequest(data, params);
}

export async function publicCreateBookingRequest(data: CreateBookingRequestDto, params?: RequestParams) {
  return hsService.api.publicCreateBookingRequest(data, params);
}

export async function publicCreatePlanRequest(data: CreatePlanRequestDto, params?: RequestParams) {
  return hsService.api.publicCreatePlanRequest(data, params);
}

export async function publicCreateContactRequest(data: CreateContactRequestDto, params?: RequestParams) {
  return hsService.api.publicCreateContactRequest(data, params);
}

export async function getHealthCheckerControllerCheckDatabase(params?: RequestParams) {
  return hsService.api.healthCheckerControllerCheckDatabase(params);
}

export async function getHealthCheckerControllerCheckSupabase(params?: RequestParams) {
  return hsService.api.healthCheckerControllerCheckSupabase(params);
}

export async function getHealthCheckerControllerCheckMonitoring(params?: RequestParams) {
  return hsService.api.healthCheckerControllerCheckMonitoring(params);
}

export async function getHealthCheckerControllerCheckInstance(params?: RequestParams) {
  return hsService.api.healthCheckerControllerCheckInstance(params);
}

export async function getHealthCheckerControllerCheck(params?: RequestParams) {
  return hsService.health.healthCheckerControllerCheck(params);
}

export async function getAppControllerAppInfo(params?: RequestParams) {
  return hsService.appControllerAppInfo(params);
}
