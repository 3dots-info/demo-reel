// React Imports
import React from "react"

// Third Party Imports
import { useParams, useNavigate } from "react-router-dom"

// Shopify Imports
import { ArrowLeftIcon } from "@shopify/polaris-icons"
import { Icon, Text, Button, Card, Page, BlockStack, Banner, Tooltip } from "@shopify/polaris"

// Images
import TagProductImg from "../../assets/TagProductImg.png"
import buttonLink from "../../assets/buttonLink.png"
import Quiz from "../../assets/Quiz.png"
import NoAction from "../../assets/NoAction.png"

// Custom Component
import { handleErrorResponse } from "../../services/ApiMesaageHandling"
import useApi from "../../CustComponent/Api"
import { useShop } from "../../services/ShopContext"
import { usePlan } from "../../services/PlanContext"
import placeholderimage from "../../assets/placeholderimage.png"

const SetAnAction = () => {
	// Hooks
	const { id } = useParams()
	const navigate = useNavigate()
	const { Apicall } = useApi()
	const shopName = useShop()
	const { selectedPlans } = usePlan()

	const handleNoAction = async () => {
		try {
			const { status, error } = await Apicall(
				`reels-library/set-action/?shop=${shopName}`,
				"POST",
				{
          id: id,
					interaction: "noAction",
				}
			)
			if (status) {
				navigate(-1)
			} else {
				handleErrorResponse(error)
			}
		} catch (err) {
			console.error("Unexpected error:", err)
		}
	}

	const actionList = [
		{
			title: "Tag Product",
			description:
				"Make products the star by using high-quality visuals and styling.",
			button: (
				<Button
					variant="primary"
					onClick={() =>
						navigate(`/reels_library/tag_product/${id}`, {
							state: { newAction: true },
						})
					}
				>
					{" "}
					Add Product{" "}
				</Button>
			),
			link: "button_link",
			image: TagProductImg,
		},
		{
			title: "Button / Link",
			description: "Create a custom button and link it to any page within or outside your store.",
			button: (selectedPlans.planType === "Free Plan" ?
				<Tooltip content="Upgrade plan to use this feature.">
					<Button
						variant="primary"
						disabled={selectedPlans.planType === "Free Plan"}
						onClick={() =>
							navigate(`/reels_library/button_link/${id}`, {
								state: { newAction: true },
							})
						}
					>
						Add Button/Link
					</Button>
				</Tooltip>
				:
				<Button
					variant="primary"
					disabled={selectedPlans.planType === "Free Plan"}
					onClick={() =>
						navigate(`/reels_library/button_link/${id}`, {
							state: { newAction: true },
						})
					}
				>
					Add Button/Link
				</Button>
			),
			link: "button_link",
			image: buttonLink,
		},
		{
			title: "Quiz",
			description: "Display a quiz and engage with users through multiple-choice questions.",
			button: (selectedPlans.planType === "Free Plan" ?
				<Tooltip content="Upgrade plan to use this feature.">
					<Button
						variant="primary"
						disabled={selectedPlans.planType === "Free Plan"}
					>
						Add Quiz
					</Button>
				</Tooltip>
				:
				<Button
					variant="primary"
					onClick={() =>
						navigate(`/reels_library/quiz/${id}`, {
							state: { newAction: true },
						})
					}
				>
					Add Quiz
				</Button>
			),
			link: "button_link",
			image: Quiz,
		},
		{
			title: "No Action",
			description:
				"Focus on a non-action-oriented approach for optimal user education.",
			button: (
				<Button variant="primary" onClick={handleNoAction}>
					{" "}
					No Action{" "}
				</Button>
			),
			link: "button_link",
			image: NoAction,
		},
	]

	return (
		<Page title="Set an Action" backAction={{onAction : () => navigate("/reels_library")}}>
			<BlockStack gap={400}>
				{selectedPlans.planType === "Free Plan" && (
					<Banner
						title="Warning"
						tone="warning"
						action={{content: 'Upgrade plan', onAction : () => navigate("/pricing"), variant: 'primary'}}
					>
						<p>In Free Plan you can only tag product with reels</p>
					</Banner>
				)}
					
				{actionList.map((action, index) => (
					<Card key={index}>
						<div
							style={{
								display: "flex",
								justifyContent: "space-between",
							}}
							onClick={action.onClick}
						>
							<div
								style={{
									display: "flex",
									flexDirection: "column",
									justifyContent: "space-between",
								}}
							>
								<BlockStack gap={200}>
									<Text variant="headingMd" fontWeight="semibold" as="p">
										{action.title}
									</Text>
									<Text as="p">{action.description}</Text>
								</BlockStack>
								<div>{action.button}</div>
							</div>
							<div style={{ width: "140px" }}>
								<img
									alt="TagProductImg"
									width="100%"
									height="120px"
									style={{
										objectFit: "cover",
										objectPosition: "center",
									}}
									src={action.image || placeholderimage}
								/>
							</div>
						</div>
					</Card>
				))}
			</BlockStack>
		</Page>
	)
}

export default SetAnAction
