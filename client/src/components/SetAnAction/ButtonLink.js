// React Imports
import React, { useEffect, useState } from "react"

// Shopify Imports
import { Button, Card, Checkbox, Icon, Text, TextField, Page, Grid } from "@shopify/polaris"
import {
	AffiliateIcon,
	ArrowLeftIcon,
	PlayIcon,
	SoundIcon,
} from "@shopify/polaris-icons"

// Third Party Component
import { useLocation, useNavigate, useParams } from "react-router-dom"

// Custom Component
import useApi from "../../CustComponent/Api"
import { handleErrorResponse } from "../../services/ApiMesaageHandling"

// Icon
import ReelImg from "../../assets/accordionSvg/ReelImg.svg"

const ButtonLink = () => {

	 useEffect(() => {
		// Initialize Tawk.to
		window.Tawk_API = window.Tawk_API || {};
		window.Tawk_LoadStart = new Date();
	
		const s1 = document.createElement("script");
		s1.async = true;
		s1.src = "https://embed.tawk.to/6830083f9804ee190879f2a0/1irtq0e69";
		s1.charset = "UTF-8";
		s1.setAttribute("crossorigin", "*");
		document.body.appendChild(s1);
	
		return () => {
		  s1.remove();
		};
	  }, []);
	  
	// Hooks
	const { id } = useParams()
	const navigate = useNavigate()
	const { Apicall } = useApi()
	const location = useLocation()
	const { newAction } = location.state || {}

	// State
	const [formData, setFormData] = useState({})
	const [loading, seLoading] = useState(false)

	const getButtonLinkData = async () => {
		try {
			const { data, status } = await Apicall(`link/get-Link/${id}`, "GET")

			if (status) {
				setFormData({
					heading: data.data.heading,
					subHeading: data.data.subHeading,
					buttonText: data.data.buttonText,
					buttonLink: data.data.buttonLink,
					openInNewTab: data.data.openInNewTab,
				})
			} else {
				// handleErrorResponse(error);
			}
		} catch (err) {
			console.error("Unexpected error fetching quiz:", err)
		}
	}

	useEffect(() => {
		getButtonLinkData()
	}, [id])

	const handleFormChange = (value, name) => {
		setFormData({ ...formData, [name]: value })
	}

	// Submit Data
	const handleSaveData = async () => {
		seLoading(true)
		try {
			const { status, error } = await Apicall(
				`link/create-Link/${id}`,
				"POST",
				{
					interaction: "buttonLink",
					heading: formData.heading,
					subHeading: formData.subHeading,
					buttonText: formData.buttonText,
					buttonLink: formData.buttonLink,
					openInNewTab: formData.openInNewTab,
				}
			)
			// await Apicall(`reels-library/set-action?shop=${shopName}`, "POST", {
			//     id: id,
			//     interaction: "buttonLink",
			//     heading: formData.heading,
			//     subHeading: formData.subHeading,
			//     buttonText: formData.buttonText,
			//     buttonLink: formData.buttonLink,
			//     openInNewTab: formData.openInNewTab
			// });
			seLoading(false)
			if (status) {
				if (newAction) {
					navigate("/reels_library")
				} else {
					navigate(-1)
				}
			} else {
				handleErrorResponse(error)
			}
		} catch (err) {
			handleErrorResponse(err)
		}
	}

	return (
		<Page title="Create a Custom Button or Link" backAction={{onAction : () => navigate(-1)}}>
			<Card padding={0}>
				<Grid>
					<Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 4, xl: 4 }}>
						<div
							style={{
								width: "100%",
								padding: "16px",
								backgroundColor: "#F3F3F3",
								height: "calc(100vh - 200px)",
								display: "flex",
								flexDirection: "column",
								gap: "1rem",
								overflow: "auto",
								scrollbarWidth: "thin",
							}}
						>
							<TextField
								label="Button Heading (Optional)"
								type="text"
								placeholder="Enter Heading"
								value={formData.heading}
								onChange={value =>
									handleFormChange(value, "heading")
								}
							/>
							<TextField
								label="Button Subheading (Optional)"
								type="text"
								placeholder="Enter SubHeading"
								value={formData.subHeading}
								onChange={value =>
									handleFormChange(value, "subHeading")
								}
							/>
							<TextField
								label="Button Text"
								type="text"
								placeholder="Enter Button Text"
								value={formData.buttonText}
								onChange={value =>
									handleFormChange(value, "buttonText")
								}
							/>
							<TextField
								label="Button Link"
								type="url"
								placeholder="Enter Link"
								value={formData.buttonLink}
								onChange={value =>
									handleFormChange(value, "buttonLink")
								}
							/>
							<Checkbox
								label="Open Link in new tab"
								checked={formData.openInNewTab}
								onChange={value =>
									handleFormChange(value, "openInNewTab")
								}
							/>
						</div>
					</Grid.Cell>
					<Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 4, lg: 8, xl: 8 }}>
						<div
							style={{
								width: "100%",
								padding: "16px",
								height: "calc(100vh - 200px)",
								display: "flex",
								justifyContent: "center",
								alignItems: "center",
							}}
						>
							<div
								style={{ position: "relative", width: "280px" }}
							>
								<img src={ReelImg} width="100%" alt="" />
								<div
									style={{
										position: "absolute",
										top: 10,
										right: 0,
									}}
								>
									<div
										style={{
											backgroundColor: "#F3F3F3",
											width: "30px",
											height: "30px",
											display: "flex",
											justifyContent: "center",
											alignItems: "center",
											borderRadius: "10px 0px 0px 10px",
										}}
									>
										<Icon source={SoundIcon} />
									</div>
									<div
										style={{
											backgroundColor: "#F3F3F3",
											width: "30px",
											height: "30px",
											display: "flex",
											justifyContent: "center",
											alignItems: "center",
											borderRadius: "10px 0px 0px 10px",
											marginTop: "10px",
										}}
									>
										<Icon source={AffiliateIcon} />
									</div>
								</div>
								<div
									style={{
										position: "absolute",
										top: 10,
										left: 5,
									}}
								>
									<div
										style={{
											backgroundColor: "rgb(53 53 53)",
											padding: "5px",
											display: "flex",
											justifyContent: "center",
											alignItems: "center",
											borderRadius: "10px",
											color: "white",
											gap: "0.3rem",
										}}
									>
										<Icon source={PlayIcon} /> 2:36
									</div>
								</div>
								<div
									style={{
										position: "absolute",
										bottom: 20,
										left: 10,
										width: "260px",
									}}
								>
									<div
										style={{
											display: "flex",
											flexDirection: "column",
											marginBottom: "10px",
											gap: "0.3rem",
										}}
									>
										<p
											style={{
												fontSize: "16px",
												fontWeight: "500",
											}}
										>
											{formData.heading}
										</p>
										<span style={{ lineHeight: "14px" }}>
											{formData.subHeading}
										</span>
									</div>
									<div
										style={{
											backgroundColor: "white",
											padding: "7px",
											borderRadius: "10px",
											display: "flex",
											justifyContent: "center",
											cursor: "pointer",
											fontWeight: "500",
										}}
									>
										{formData.buttonText || "Shop Now"}
									</div>
								</div>
							</div>
						</div>
					</Grid.Cell>
				</Grid>
				<div
					style={{
						display: "flex",
						justifyContent: "end",
						padding: "16px",
						borderTop: "1px solid #e3e3e3",
					}}
				>
					<Button
						variant="primary"
						loading={loading}
						onClick={handleSaveData}
					>
						Save
					</Button>
				</div>
			</Card>
		</Page>
	)
}

export default ButtonLink
