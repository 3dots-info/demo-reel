// React Imports
import React, { useEffect, useState } from "react"

// Third Party Imports
import { useNavigate } from "react-router-dom"

// Shopify Imports
import {
	Card,
	Text,
	ButtonGroup,
	Button,
	Banner,
	Badge,
	Page,
	BlockStack,
	Tooltip,
	Grid,
	InlineStack,
	Icon
} from "@shopify/polaris"

// Image
import Frame2 from "../../assets/Frame2.png"
import Frame6 from "../../assets/Frame6.png"

import playlistFrame from "../../assets/playlist.png"
import reelPopFrame from "../../assets/reel_pop.png"
import ppReelFrame from "../../assets/pp_reel.png"

// Custom Component
import useApi from "../../CustComponent/Api"
import { useShop } from "../../services/ShopContext"

import "../../App.css"
import { usePlan } from "../../services/PlanContext"
import { VideoViewer } from "../../CustComponent/VideoViewer"
import { ViewIcon } from "@shopify/polaris-icons"

const Widgets = () => {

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
	const { Apicall } = useApi()
	const shopName = useShop()
	const { selectedPlans, getSelectedPlan } = usePlan()

	// State
	const [isBannerVisible, setIsBannerVisible] = useState(true)
	const [isPopupOpen, setIsPopupOpen] = useState(false)
	const [titleVideo, setTitleVideo] = useState("")
	const [totalRecords, setTotalRecords] = useState()
	const [openPreviewButton, setOpenPreviewButton] = useState({open: false, index: null});
	const [openPreviewModal, setOpenPreviewModal] = useState({open: false, data: null});

	const fetchTotalRecords = async () => {
		try {
			const { data, status } = await Apicall(
				`change-product-staus/total-records?shopName=${shopName}`,
				"GET"
			)
			if (status) {
				setTotalRecords(data.data)
			}
		} catch (error) {
			console.log("error", error)
		}
	}

	useEffect(() => {
		fetchTotalRecords();
		getSelectedPlan();
	}, [])

	useEffect(() => {
		const bannerDismissed = localStorage.getItem(
			"widgetSetupBannerDismissed"
		)
		if (bannerDismissed === "true") {
			setIsBannerVisible(false)
		}
	}, [])

	const handleDismissBanner = () => {
		localStorage.setItem("widgetSetupBannerDismissed", "true")
		setIsBannerVisible(false)
	}

	const handlePopup = value => {
		setIsPopupOpen(true)
		setTitleVideo(value)
	}

	const closePopup = () => {
		setIsPopupOpen(false)
	}

	const widgets = [
		{
			title: "Reels Playlist",
			total: `${totalRecords?.Playlist?.total || 0 } Playlist`,
			enable: `${totalRecords?.Playlist?.published || 0 } Enabled`,
			disable: `${totalRecords?.Playlist?.unpublished || 0 } Disable`,
			description: "Use the playlist carousel to display videos on the homepage or any page of your store",
			setupLink: "How to setup?",
			buttons: [
				selectedPlans.p_reached ?
					<Tooltip content="Plan limit reached. Upgrade your plan to create more playlists.">
						<Button onClick={() => navigate("/widgets/add_new_playlist")} disabled={selectedPlans.p_reached ? true : false}>
							Create Playlist
						</Button>
					</Tooltip> :
					<Button onClick={() => navigate("/widgets/add_new_playlist")}>
						Create Playlist
					</Button>,
				<Button
					variant="primary"
					onClick={() => navigate("/customize/reels_playlist")}
				>
					Customize Playlist Design
				</Button>,
				<Button
					variant="primary"
					onClick={() => navigate("/widgets/reel_playlist")}
				>
					View Playlists
				</Button>,
			],
			imageSrc: playlistFrame,
			video: "https://customize-video.s3.ap-south-1.amazonaws.com/carousel.mp4"
		},
		{
			title: "Product Page Reels",
			description: "Boost conversions by showcasing product-related UGC videos directly on product pages",
			setupLink: "How to setup?",
			buttons: [
				<Button onClick={() => navigate("/widgets/productpage")}>
					Manage Products Reels
				</Button>,
				<Button
					variant="primary"
					onClick={() => navigate("/customize/ProductPage")}
				>
					Customize Reel Design
				</Button>,
			],
			imageSrc: ppReelFrame,
			video: "https://customize-video.s3.ap-south-1.amazonaws.com/productreel.mp4"
		},
		{
			title: "Reel Pops",
			total: `${totalRecords?.ReelPops?.total || 0 } Reel Pops`,
			enable: `${totalRecords?.ReelPops?.published || 0 } Enabled`,
			disable: `${totalRecords?.ReelPops?.unpublished || 0 } Disable`,
			description: "Display shoppable videos as floating popups on any page of your store",
			setupLink: "How to setup?",
			buttons: [
				selectedPlans.rp_reached ?
					<Tooltip content="Plan limit reached. Upgrade your plan to create more reel pops.">
						<Button onClick={() => navigate("/widgets/reelpops/add_reelpops")} disabled={selectedPlans.rp_reached ? true : false}>
							Create Reel Pop
						</Button>
					</Tooltip> :
					<Button onClick={() => navigate("/widgets/reelpops/add_reelpops")}>
						Create Reel Pop
					</Button>,
				<Button
					variant="primary"
					onClick={() => navigate("/customize/reelPop")}
				>
					Customize Pop Design
				</Button>,
				<Button variant="primary" onClick={() => navigate("/widgets/reelpops")}>
					View Reel Pops
				</Button>,
			],
			imageSrc: reelPopFrame,
			video: "https://customize-video.s3.ap-south-1.amazonaws.com/reelpop.mp4"
		},
		{
			title: "Stories",
			total: `${totalRecords?.StoryPlaylist?.total || 0 } Stories`,
			enable: `${totalRecords?.StoryPlaylist?.published || 0 } Enabled`,
			disable: `${totalRecords?.StoryPlaylist?.unpublished || 0 } Disable`,
			description: "Use this widget to display videos in Instagram-style story bubbles on any page of your store",
			setupLink: "How to setup?",
			buttons: [
				selectedPlans.s_reached ?
					<Tooltip content="Plan limit reached. Upgrade your plan to create more stories.">
						<Button onClick={() => navigate("/widgets/stories/add_newstory")} disabled={selectedPlans.s_reached ? true : false || true}>
							Create Story
						</Button>
					</Tooltip> :
					<Button onClick={() => navigate("/widgets/stories/add_newstory")} disabled={true}>
						Create Story
					</Button>,
				<Button
					variant="primary"
					onClick={() => navigate("/customize/stories")}
					disabled={true}
				>
					Customize Stories Design
				</Button>,
				<Button variant="primary" onClick={() => navigate("/widgets/stories")} disabled={true}>
					View Stories
				</Button>,
			],
			imageSrc: Frame2
		},
		{
			title: "Product Page Stories",
			description: `Use this widget to display videos in Instagram-style story bubbles on product page of your store`,
			setupLink: "How to setup?",
			buttons: [
				<Button onClick={() => navigate("/widgets/product_stories")} disabled={true}>
					Manage Product Stories
				</Button>,
			],
			imageSrc: Frame6
		}
	]

	return (
		<>
			<Page title="Widgets">

				{/* {!isBannerVisible ? null : (
					<Banner
						title="Manual placement of widgets is required."
						tone="warning"
						onDismiss={handleDismissBanner}
					>
						<p>
							To provide the fastest loading speed, the app embeds
							its widgets right inside the theme, so make sure to
							add App widgets from theme customization. Click the
							"How to Setup" button next to the widget name to
							learn more.
						</p>
					</Banner>
				)} */}
				<BlockStack gap={200}>
					{widgets?.map((widget, index) => (
						<Card key={index}>
							<InlineStack gap={200} align="space-between">
								<BlockStack align="space-between">
									<BlockStack>
										<div
											style={{
												display: "flex",
												columnGap: "6px",
												marginBottom: "12px",
											}}
										>
											<Text variant="headingLg" as="h4">
												{widget.title}
											</Text>
											{widget.total && (
												<Badge>{widget.total}</Badge>
											)}
											{widget.enable && (
												<Badge tone="success">
													{widget.enable}
												</Badge>
											)}
											{widget.disable && (
												<Badge tone="critical">
													{widget.disable}
												</Badge>
											)}
											{(widget.title === "Stories" || widget?.title === "Product Page Stories") && (
												<Badge tone="attention-strong">
													Comming soon
												</Badge>
											)}
										</div>
										<Text as="p">{widget.description}</Text>
									</BlockStack>
									<div>
										<ButtonGroup>
											{widget.buttons.map(
												(button, btnIndex) => (
													<div
														key={btnIndex}
														style={{
															display: "inline-block",
															marginRight: "8px",
														}}
													>
														{button}
													</div>
												)
											)}
										</ButtonGroup>
									</div>
								</BlockStack>
								<div
									style={{position: "relative"}}
									onMouseEnter={(e) => {
										setOpenPreviewButton({open: true, index: index});
									}}
									onMouseLeave={(e) => {
										setOpenPreviewButton({open: false, index: index});
									}}
								>
									{widget?.video ? (openPreviewButton?.open && (openPreviewButton?.index == index)) &&
										<div
											onClick={() => setOpenPreviewModal({ isOpen: true, data: widget?.video })}
											style={{
												position: 'absolute',
												zIndex: 5,
												top: 0,
												left: 0,
												right: 0,
												bottom: 0,
												margin: "auto",
												width: "95px",
												height: "30px",
											}}
										>
											<Button>
												<InlineStack gap={100} blockAlign="center">
													<Icon source={ViewIcon} />Preview
												</InlineStack>
											</Button>
										</div> : ""
									}
									
									<img
										alt=""
										width="100%"
										height="140px"
										style={{
											objectFit: "cover",
											objectPosition: "center",
											opacity: (openPreviewButton?.open && (openPreviewButton?.index == index)) ? 0.3 : 1,
										}}
										src={widget.imageSrc}
									/>
								</div>
							</InlineStack>
						</Card>
					))}
				</BlockStack>
			</Page>

			<VideoViewer
				openPreviewModal={openPreviewModal}
				setOpenPreviewModal={setOpenPreviewModal}
			/>

			{isPopupOpen && (
				<div
					style={{
						position: "fixed",
						top: "0",
						left: "0",
						width: "100%",
						height: "100%",
						backgroundColor: "rgba(0, 0, 0, 0.5)",
						display: "flex",
						justifyContent: "center",
						alignItems: "center",
						zIndex: "1000",
					}}
				>
					<div
						style={{
							position: "relative",
							width: "80%",
							maxWidth: "800px",
							backgroundColor: "#fff",
							borderRadius: "8px",
							padding: "20px",
							boxShadow: "0 4px 10px rgba(0, 0, 0, 0.3)",
						}}
					>
						<button
							style={{
								position: "absolute",
								top: "10px",
								right: "10px",
								background: "transparent",
								border: "none",
								fontSize: "18px",
								cursor: "pointer",
							}}
							onClick={closePopup}
						>
							&times;
						</button>
						<h2>{titleVideo}</h2>
						<video
							controls
							style={{
								width: "100%",
								borderRadius: "8px",
								marginTop: "10px",
							}}
						>
							<source
								src="https://www.w3schools.com/html/mov_bbb.mp4"
								type="video/mp4"
							/>
							Your browser does not support the video tag.
						</video>
					</div>
				</div>
			)}
		</>
	)
}

export default Widgets
