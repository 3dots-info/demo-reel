import React, { createContext, useContext, useState, useEffect } from "react"
import { useShop } from "./ShopContext"
import useApi from "../CustComponent/Api"
import { handleErrorResponse } from "./ApiMesaageHandling"

const PlanContext = createContext()

export const PlanProvider = ({ children }) => {
	// Hooks
	const shopName = useShop()
	const { Apicall } = useApi()

	// State
	const [selectedPlans, setSelectedPlans] = useState({})
	const [isWelcome, setIsWelcome] = useState(false)
	const [isLoading, setIsLoading] = useState(true)

	const getSelectedPlan = async () => {
		try {
			if (shopName) {
				const { data, status, error } = await Apicall(
					`sub-scription/plan-list?shop=${shopName}`,
					"GET"
				)
				if (status) {
					setSelectedPlans(data.data.plan)
					setIsWelcome(data.data.isWelcome)
				} else {
					handleErrorResponse(error)
				}
			}
		} catch (error) {
			console.error("Error fetching selected plan:", error)
		} finally {
			setIsLoading(false)
		}
	}

	useEffect(() => {
		getSelectedPlan()
	}, [shopName])

	const isPlanSelected = Object.keys(selectedPlans).length > 0

	return (
		<PlanContext.Provider
			value={{
				selectedPlans,
				isWelcome,
				isLoading,
				isPlanSelected,
				getSelectedPlan,
			}}
		>
			{children}
		</PlanContext.Provider>
	)
}

export const usePlan = () => useContext(PlanContext)
