import {
  CompSalesOrderDTO,
  CompSalesOrderLineDTO,
  CompSalesOrderResultDTO,
  CreateSalesOrderDTO,
  SalesOrderBillDTO,
  SalesOrderBillQueryDTO,
  SalesOrderFilterDTO,
  SalesOrderLineListResponseDTO,
  SalesOrderListResponseDTO,
  UpdateSalesOrderDTO,
  UpdateSalesOrderLineDTO,
  UpsertSalesOrderLineDTO,
  VoidSalesOrderLineDTO,
  SettleSalesOrderDTO,
  SettleSalesOrderResultDTO,
  EditSalesOrderDTO,
  EditSalesOrderPreviewDTO,
  EditSalesOrderPreviewResultDTO,
  EditSalesOrderResultDTO,
  SalesOrderEditDTO,
} from "../../application/dtos/SalesOrderDTO";
import { SalesOrder, SalesOrderLine } from "../entities/Cashier";

export interface ISalesOrderRepository {
  getSalesOrders(params?: SalesOrderFilterDTO): Promise<SalesOrderListResponseDTO>;
  getSalesOrderById(id: string): Promise<SalesOrder>;
  getSalesOrderBill(
    id: string,
    query?: SalesOrderBillQueryDTO
  ): Promise<SalesOrderBillDTO>;
  createSalesOrder(payload: CreateSalesOrderDTO): Promise<SalesOrder>;
  updateSalesOrder(id: string, payload: UpdateSalesOrderDTO): Promise<SalesOrder>;
  deleteSalesOrder(id: string): Promise<SalesOrder>;
  settleSalesOrder(
    id: string,
    payload: SettleSalesOrderDTO
  ): Promise<SettleSalesOrderResultDTO>;
  /** Comps the whole bill and closes the order; no payment follows. */
  compSalesOrder(
    id: string,
    payload: CompSalesOrderDTO
  ): Promise<CompSalesOrderResultDTO>;
  previewSalesOrderEdit(
    id: string,
    payload: EditSalesOrderPreviewDTO
  ): Promise<EditSalesOrderPreviewResultDTO>;
  /** A manager's approval token rides along; see ApiShiftRepository.approve. */
  editSalesOrder(
    id: string,
    payload: EditSalesOrderDTO,
    approverToken: string
  ): Promise<EditSalesOrderResultDTO>;
  getSalesOrderEdits(id: string): Promise<SalesOrderEditDTO[]>;
  getSalesOrderLines(
    salesOrderId: string,
    params?: SalesOrderFilterDTO
  ): Promise<SalesOrderLineListResponseDTO>;
  getSalesOrderLineById(
    salesOrderId: string,
    lineId: string
  ): Promise<SalesOrderLine>;
  addSalesOrderLine(
    salesOrderId: string,
    payload: UpsertSalesOrderLineDTO
  ): Promise<SalesOrderLine>;
  updateSalesOrderLine(
    salesOrderId: string,
    lineId: string,
    payload: UpdateSalesOrderLineDTO
  ): Promise<SalesOrderLine>;
  deleteSalesOrderLine(salesOrderId: string, lineId: string): Promise<SalesOrderLine>;
  fireSalesOrderLine(salesOrderId: string, lineId: string): Promise<SalesOrderLine>;
  readySalesOrderLine(salesOrderId: string, lineId: string): Promise<SalesOrderLine>;
  serveSalesOrderLine(salesOrderId: string, lineId: string): Promise<SalesOrderLine>;
  voidSalesOrderLine(
    salesOrderId: string,
    lineId: string,
    payload: VoidSalesOrderLineDTO
  ): Promise<SalesOrderLine>;
  compSalesOrderLine(
    salesOrderId: string,
    lineId: string,
    payload: CompSalesOrderLineDTO
  ): Promise<SalesOrderLine>;
}
