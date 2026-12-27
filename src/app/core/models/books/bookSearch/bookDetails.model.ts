import { IGenericBookUserData } from "../bookUserData.model";
import { IGenericBookDetails } from "../bookDetails.model";

export interface IBookDetails
  extends IGenericBookDetails, IGenericBookUserData {}
