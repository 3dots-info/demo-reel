import { useAppBridge } from "@shopify/app-bridge-react";
import { toast } from "react-toastify";

// Handle success response from the API
export function handleSuccessResponse(message) {
  toast.success(message || "Operation successful!");
}


export function useToastHandler() {
  // const appBridge = useAppBridge();

  const showToast = (message, isError) => {
    // appBridge.toast.show(message || "Operation successful!", {duration: 3000, isError: isError});
    toast.success(message || "Operation successful!");
  };

  return showToast;
}

// Handle error response from the API
export function handleErrorResponse(error) {
  
  if (error?.response) {
    const { status, data } = error.response;

    switch (status) {
      case 400:
        toast.warning(data?.message || "Bad Request, please check your input.");
        break;
      case 401:
        toast.warning(data?.message || "Unauthorized request");
        break;
      case 404:
        toast.warning(data?.message || "Not Found.");
        break;
      case 500:
        toast.error(
          data?.message || "Internal Server Error, please try again."
        );
        break;
      default:
        toast.error(data?.message || "An unknown error occurred.");
    }
  } else {
    toast.error(error || "Network error, please check your connection.");
  }
}

export function handleErrorResponse2(error) {
  if (error?.statusCode) {
      if (error.statusCode === 400) {
          toast.warning(error.message || "Bad Request.");
      } else if (error.statusCode === 500) {
          toast.error(error.message || "Internal Server Error.");
      } else {
          toast.error(error.message || "An unknown error occurred.");
      }
  } else {
      toast.error(error.message || "Network error, please check your connection.");
  }
}

export function handleErrorResponse3(error) {
  let errorMessage = "An unknown error occurred.";
  
  try {
      const errorData = JSON.parse(error.message);
      if (errorData?.statusCode) {
          if (errorData.statusCode === 400) {
              errorMessage = errorData.message || "Bad Request.";
              toast.warning(errorMessage);
          } else if (errorData.statusCode === 500) {
              errorMessage = errorData.message || "Internal Server Error.";
              toast.error(errorMessage);
          } else {
              errorMessage = errorData.message || "An unknown error occurred.";
              toast.error(errorMessage);
          }
      } else {
          errorMessage = errorData.message || "Network error, please check your connection.";
          toast.error(errorMessage);
      }
  } catch (e) {
      toast.error(errorMessage);
  }
}

