// React Imports
import React, { useEffect, useState } from "react"

// Shopify Imports
import { Bleed, BlockStack, Box, Button, Card, Icon, InlineStack, Page, Text } from "@shopify/polaris"
import { ArrowLeftIcon, CartIcon, PlusIcon } from "@shopify/polaris-icons"

// Third Party Imports
import { useNavigate, useParams } from "react-router-dom"

// Custom Component
import { useShop } from "../../../services/ShopContext"
import AttachedStoryPopup from "./AttachedStoriesPopup"
import { handleErrorResponse, useToastHandler } from "../../../services/ApiMesaageHandling"

// Images
import placeholderimage from "../../../assets/placeholderimage.png"
import useApi from "../../../CustComponent/Api"

const AddProductReels = () => {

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
	const navigate = useNavigate()
	const backendBaseUrl = process.env.REACT_APP_API_URL
	const shopName = useShop()
	const showToast = useToastHandler();
	const { id } = useParams()
	const { Apicall } = useApi()

	// State
	const [loading, setLoading] = useState(false)
	const [isAttachedReelPopupOpen, setIsAttachedReelPopupOpen] = useState(false)
	const [stories, setStories] = useState([])
	const [reelPagination, setReelPagination] = useState({})
	const [selectedStories, setSelectedStories] = useState([])
	const [productHandle, setProductHandle] = useState("");
	const [fetchData, setFetchData] = useState([])
	const [cusStory, setCusStory] = useState({})

	const getCustomizeData = async () => {
		try {
			const { data, status, error } = await Apicall(`customize-design/configure-list?shop=${shopName}&path=stories`,"GET")

			if (status) {
				setCusStory(data?.data)
			}
		} catch (error) {
			handleErrorResponse(error)
		}
	}

	useEffect(() => {
		getCustomizeData() 
	}, [])
	
		const fetchDataList = async (page = 1, search = "") => {
			try {
				if (!id) return

				const { data, status, error } = await Apicall(
					`story-playlist/get-playlist/${shopName}?page=${page}&search=${search}&status=published`,
					"GET"
				)
				if (status) {
					setStories(data?.data)
					setReelPagination(data?.pagination)
				} else {
					setStories([])
					handleErrorResponse(error)
					return
				}
			} catch (err) {
				console.error(
					"Error in fetchData:",
					err.response?.data || err.message
				)
			}
		}

	const getStoryListById = async () => {
		try {
			const res = await fetch(`${backendBaseUrl}/product-page-story/get-story-id/${id}?shop=${shopName}`)
			const resData = await res.json()
			
			setFetchData(resData?.data)
			setProductHandle(resData?.data?.handle)
			setSelectedStories([resData?.data?.selectedStory])
		} catch (err) {
			console.error( "Error in fetchData:", err.response?.data || err.message)
		}
	}

	useEffect(() => {
		getStoryListById()
	}, [])

	const showAddReelPopup = () => {
		setIsAttachedReelPopupOpen(true)
	}

	const handleSelectedReels = reels => {
		setSelectedStories(prevReels => {
			const updatedReels = reels.filter(
				reel => !prevReels.some(prevReel => prevReel._id === reel._id)
			)

			const remainingReels = prevReels.filter(prevReel =>
				reels.some(reel => reel._id === prevReel._id)
			)

			return [...remainingReels, ...updatedReels]
		})
	}

	const initialSelectedIds = selectedStories?.map(reels => reels?._id)

	const handleSubmit = async () => {
		const passData = {
			selectedStory: initialSelectedIds.toString(),
		}
		setLoading(true)
		try {
			const { data, status, error } = await Apicall(
				`product-page-story/update-story/${id}?shop=${shopName}`,
				"PUT",
				passData
			);

			if (status) {
				showToast(data.message)
				setLoading(false)
				setSelectedStories([])
				navigate("/widgets/product_stories")
			} else {
				// handleErrorResponse(error)
				showToast(error, true)
				setLoading(false)
			}
		} catch (error) {
			handleErrorResponse(error)
			setLoading(false)
		}
	}

	return (
		<Page backAction={{onAction : () => navigate("/widgets/product_stories")}}>
			<BlockStack gap={200}>
				<Card>
					<InlineStack align="space-between" blockAlign="center">
						<div
							style={{
								display: "flex",
								alignItems: "center",
								gap: "1rem"
							}}
						>
							<img
								src={
									fetchData.imageUrl == null
										? placeholderimage
										: fetchData.imageUrl
								}
								width="80px"
								height="80px"
							/>
							<div>
								<h2
									style={{
										fontSize: "13px",
										fontWeight: "bold",
										marginTop: "8px",
									}}
								>
									{fetchData.title}
								</h2>
							</div>
						</div>
						<div>
							<Button onClick={() => window.open(`https://${(shopName)}/products/${productHandle}`)}>
								<div
									style={{
										display: "flex",
										alignItems: "center",
										columnGap: "2px",
									}}
								>
									<Icon source={CartIcon} tone="base" /> View
									Products
								</div>
							</Button>
						</div>
					</InlineStack>
				</Card>

				<Card padding={0}>
					<div
						style={{
							padding: "10px",
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center"
						}}
					>
						<div>
							<h2 style={{ fontSize: "13px", fontWeight: "bold" }}>
								Stories
							</h2>
							<span style={{ color: "#6b6b6b" }}>
								Showcase your products with engaging stories to drive customer engagement.
							</span>
						</div>

						<div>
							<Button onClick={showAddReelPopup}>
								<div
									style={{
										display: "flex",
										alignItems: "center",
										columnGap: "2px",
									}}
								>
									<Icon source={PlusIcon} tone="base" /> Attached
									Stories Playlist
								</div>
							</Button>
						</div>
					</div>
				</Card>

				<Card padding={0}>
					<Bleed marginBlockEnd="400" marginInline="100">
						<Box background="bg-surface-secondary" padding="300">
							<Text as="h3" variant="headingSm" fontWeight="medium">
								Story Preview
							</Text>
						</Box>
					</Bleed>
					<div
						style={{
							padding: "1rem",
							display: "flex",
							gap: cusStory?.storyCards?.gapBetweenStories,
							overflow: "auto",
							scrollbarWidth: "thin",
						}}
					>
						{selectedStories?.[0]?.stories?.map((v, i) => (
							<div
								key={i}
								style={{
									display: "flex",
									flexDirection: "column",
									alignItems: "center",
								}}
							>
								<div
									style={{
										width: cusStory?.storyCards?.cardWidthDesktop,
										height: cusStory?.storyCards?.cardWidthDesktop,
										marginTop: "10px",
										borderRadius: "50%",
										border: `${cusStory?.borderData?.size}px ${cusStory?.borderData?.borderStyle} ${cusStory?.storyCards?.highlightColor}`,
									}}
								>
									<img
										alt=""
										style={{ borderRadius: "50%" }}
										width="100%"
										height="100%"
										src={v.coverImage}
									/>
								</div>
								<Text>{v.highlightTitle}</Text>
							</div>
						))}
					</div>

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
							onClick={handleSubmit}
							loading={loading}
						>
							Update
						</Button>
					</div>
				</Card>

				<AttachedStoryPopup
					stories={stories}
					isAttachedReelPopupOpen={isAttachedReelPopupOpen}
					setIsAttachedReelPopupOpen={setIsAttachedReelPopupOpen}
					onSelectionChange={handleSelectedReels}
					initialSelectedIds={initialSelectedIds}
					reelPagination={reelPagination}
					getReels={fetchDataList}
				/>
			</BlockStack>
		</Page>
	)
}

export default AddProductReels
