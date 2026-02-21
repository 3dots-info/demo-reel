import { useState } from "react";

const useApi = () => {

    const backendBaseUrl = process.env.REACT_APP_API_URL;

    const Apicall = async (endpoint, method = "GET", body = null) => {

        let callData = null;
        let callStatus = false;
        let loading = true;
        let callError = null;

        try {
            const response = await fetch(`${backendBaseUrl}/${endpoint}`, {
                method,
                headers: {
                    "Content-Type": "application/json",
                },
                body: body ? JSON.stringify(body) : null,
            });

            callStatus = response.ok;

            if (response.ok) {
                callData = await response.json();
            } else {
                const errorData = await response.json();
                callError = errorData.message || `Error: ${response.status} ${response.statusText}`;
            }
        } catch (err) {
            callError = err.message;
        } finally {
            loading = false;
        }

        return { data: callData, loading: loading, status: callStatus, error: callError };
    };

    return { Apicall };
};

export default useApi;
