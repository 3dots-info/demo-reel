// React Imports
import React, { useState, useEffect, useRef } from "react"

// Shopify Polaris Imports
import {
	Icon,
	Text,
	Button,
	Card,
	TextField,
	Select,
	Checkbox,
	Tooltip,
	ButtonGroup,
	Divider,
	Autocomplete,
	LegacyStack,
	Tag, InlineStack, Box,
	InlineError, Page,
	BlockStack,
	Spinner,
	InlineGrid,
	Grid,
	Badge
} from "@shopify/polaris"

// Shopify Polaris Icons
import {
	DeleteIcon,
	DataTableIcon,
	CalculatorIcon,
	ThemeIcon,
	AlertCircleIcon,
	DragHandleIcon,
	ViewIcon
} from "@shopify/polaris-icons"

// Custom Component
import AttachedReelPopup from "./AttachedReelPopup"
import { useShop } from "../../../services/ShopContext"
import {
	handleErrorResponse,
	useToastHandler
} from "../../../services/ApiMesaageHandling"
import carousel from "../../../assets/carouselview.png"
import grid from "../../../assets/gridview.png"
import stackview from "../../../assets/stackview.png"

// Third Party Imports
import { useNavigate, useParams } from "react-router-dom"
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

// Css
import "./ReelPlaylist.css"
import useApi from "../../../CustComponent/Api"
import { VideoViewer } from "../../../CustComponent/VideoViewer"
import { ReelViewer } from "../../../CustComponent/ReelViewer"

const ItemType = 'REEL';

const AddNewPlaylist = () => {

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
	const shopName = useShop()
	const showToast = useToastHandler();
	const { Apicall } = useApi()

	// State
	const [isAttachedReelPopupOpen, setIsAttachedReelPopupOpen] =
		useState(false)
	const [reels, setReels] = useState([])
	const [reelPagination, setReelPagination] = useState({})
	const [selectedReels, setSelectedReels] = useState([])
	const [formData, setFormData] = useState({
		title: "",
		displayDevice: "Both",
		isFullVideoVisible: true,
		priority: "First",
		playListType: "Carousel View",
	})
	const [selectedPages, setSelectedPages] = useState(["Home Page"])
	const [selectedMode, setSelectedMode] = useState("Carousel View")
	const [checkBox, setCheckBox] = useState(false)
	const [dropDownPage, setDropDownPage] = useState([])
	const [pageData, setPageData] = useState([])
	const [loading, setLoading] = useState("")
	const [titleError, setTitleError] = useState("");
	const [openPreviewButton, setOpenPreviewButton] = useState({open: false, index: null});
	const [openPreviewModal, setOpenPreviewModal] = useState({open: false, data: null});

	const initialSelectedIds = selectedReels.map(reels => reels._id)

	const getPageData = async () => {
		try {
			const { data, status } = await Apicall(
				`change-product-staus/shopify-pages?shop=${shopName}`,
				"GET"
			)
			if (status) {
				setPageData(data?.pages)
			}
		} catch (error) {
			setPageData([])
		}
	}

	useEffect(() => {
		getPageData()
	}, [checkBox])

	const handleFormChange = (value, name) => {
		setFormData({ ...formData, [name]: value })
	}

	const handleCheckboxChange = (label, isChecked) => {
		setSelectedPages(prev =>
			isChecked ? [...prev, label] : prev.filter(page => page !== label)
		)
	}

	const handleDisplayDeviceChange = (value) => {
		setFormData(prev => ({
			...prev,
			displayDevice: value
		}));
	};

	const handleSelectedReels = reels => {
		setSelectedReels(prevReels => {
			const updatedReels = reels.filter(
				reel => !prevReels.some(prevReel => prevReel._id === reel._id)
			)

			const remainingReels = prevReels.filter(prevReel =>
				reels.some(reel => reel._id === prevReel._id)
			)

			return [...remainingReels, ...updatedReels]
		})
	}

	const getReels = async (page = 1, search = "", interaction = "") => {
		try {
			const { data, status } = await Apicall(
				`reels-library/attach-reels-list/?shop=${shopName}&page=${page}&search=${search}&sortBy=${interaction}`,
				"GET"
			)
			if (status) {
				setReels(data?.data)
				setReelPagination(data?.pagination)
			}
		} catch (error) {
			setReels([])
		}
	}

	const showAddReelPopup = () => {
		getReels()
		setIsAttachedReelPopupOpen(true)
	}

	const options2 = [
		{ label: "1", value: "First" },
		{ label: "2", value: "Second" },
		{ label: "3", value: "Third" },
		{ label: "4", value: "Fourth" },
		{ label: "5", value: "Fifth" },
	]

	useEffect(() => {
		const fetchPlaylist = async () => {
			try {
				const { data, status } = await Apicall(
					`play-list/get-playlist-id/${id}`,
					"GET"
				)
				if (status) {
					setFormData({
						title: data.data.playListName || "Playlist Title",
						priority: data.data.priority || "First",
						playListType: data.data.playListType || "Carousel View",
						displayDevice: data.data.displayDevice || "Both",
						isFullVideoVisible: data.data.isFullVideoVisible
					})
					setSelectedPages(data.data.displayOn || ["Home Page"])
					setSelectedReels(data.data.videoDetails || [])
					setSelectedMode(data.data.playListType || [])
					setDropDownPage(data.data.otherPage || [])
					data.data.otherPage.length > 0 && setCheckBox(true)
				}
			} catch (error) {
				console.error(
					"Error fetching playlist:",
					error.response?.data || error.message
				)
				handleErrorResponse(error)
			}
		}
		if (id) fetchPlaylist()
	}, [id])

	const handleSave = async () => {
		if (!formData.title.trim()) {
			setTitleError("Playlist title is required.");
			return;
		}
		setLoading("save")
		const requestBody = {
			playListType: selectedMode,
			playListName: formData.title,
			isFullVideoVisible: formData.isFullVideoVisible,
			shopName,
			videoDetails: selectedReels.map(reel => reel._id),
			displayOn: selectedPages,
			otherPage: dropDownPage,
			priority: formData.priority,
			displayDevice: formData.displayDevice
		}

		try {
			const { data, status, error } = id
				? await Apicall(`play-list/update/${id}`, "PUT", requestBody)
				: await Apicall(`play-list/save`, "POST", requestBody)

			if (status) {
				showToast(data.message)
				setTimeout(() => {
					setSelectedReels([])
					navigate("/widgets/reel_playlist")
				}, 500)
			} else {
				showToast(error, true)
			}
		} catch (error) {
			console.error(
				"Error saving playlist:",
				error.response?.data || error.message
			)
			showToast(error, true)
		} finally {
			setLoading("")
		}
	}

	const removeReel = _id =>
		setSelectedReels(prev => prev.filter(reel => reel._id !== _id))

	const handleModeChange = mode => {
		setSelectedMode(mode)
	}

	const handleTagRemove = tag => {
		setDropDownPage(prev => prev.filter(selectedTag => selectedTag !== tag))
	}

	const selectedTagMarkup = dropDownPage.map(option => {
		const tagLabel =
			pageData.find(item => item.value === option)?.label || option
		return (
			<Tag key={option} onRemove={() => handleTagRemove(option)}>
				{tagLabel}
			</Tag>
		)
	})

	const moveReel = (fromIndex, toIndex) => {
		const updated = [...selectedReels];
		const [moved] = updated.splice(fromIndex, 1);
		updated.splice(toIndex, 0, moved);
		setSelectedReels(updated);
	};

	const layoutData = [
		{
			name: "Carousel",
			view: "Carousel View",
			image: carousel,
			video: "https://customize-video.s3.ap-south-1.amazonaws.com/carousel.mp4"
		},
		{
			name: "Grid",
			view: "Grid View",
			image: grid,
			video: "https://customize-video.s3.ap-south-1.amazonaws.com/grid.mp4"
		},
		{
			name: "Stacked",
			view: "Stacked View",
			image: stackview,
			video: "https://customize-video.s3.ap-south-1.amazonaws.com/stacked.mp4"
		}
	]

	return (
		<Page
			title={id ? formData.title : "Create a New Reels Playlist"}
			backAction={{ onAction: () => navigate(id ? "/widgets/reel_playlist" : "/widgets") }}
		>
			<Card padding={0}>
				<Grid>
					<Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 4, xl: 4 }}>
						<div
							style={{
								padding: "16px",
								backgroundColor: "#F3F3F3",
								display: "flex",
								flexDirection: "column",
								height: "calc(100vh - 200px)",
								gap: "1rem",
								overflowY: "auto",
								scrollbarWidth: "thin"
							}}
						>
							<Text variant="headingMd" as="h2">
								New Playlist
							</Text>
							<TextField
								label="Playlist Title"
								name="title"
								placeholder="Enter Playlist Title"
								value={formData.title}
								onChange={value => {
									handleFormChange(value, "title")
									setTitleError("")
									if (value.trim()) setTitleError("")
								}}
								autoComplete="off"
								maxLength={40}
								showCharacterCount
								error={titleError}
							/>
							<BlockStack gap={200}>
								<Text as="p">Select Display Location</Text>
								<Card>
									<div
										className="d-flex flex-direction"
										style={{ gap: "10px", marginBottom: "8px" }}
									>
										<Checkbox
											label="Home Page"
											checked={selectedPages.includes(
												"Home Page"
											)}
											onChange={checked =>
												handleCheckboxChange(
													"Home Page",
													checked
												)
											}
										/>
										<Checkbox
											label="Collection Page"
											checked={selectedPages.includes(
												"Collection Page"
											)}
											onChange={checked =>
												handleCheckboxChange(
													"Collection Page",
													checked
												)
											}
										/>
										<Checkbox
											label="Product Page"
											checked={selectedPages.includes(
												"Product Page"
											)}
											onChange={checked =>
												handleCheckboxChange(
													"Product Page",
													checked
												)
											}
										/>
									</div>
									<div
										style={{
											display: "flex",
											flexDirection: "column",
											gap: "0.5rem",
										}}
									>
										<Divider />
										<Checkbox
											label="Other Page"
											checked={checkBox}
											onChange={e => {
												setCheckBox(e)
												e === false && setDropDownPage([])
											}}
										/>
										{checkBox && (
											<div>
												{pageData.length === 0 ? (
													<InlineError
														message="No Other Page Found"
														fieldID=""
													/>
												) : (
													<LegacyStack vertical>
														<Autocomplete
															allowMultiple
															options={pageData.map(
																v => ({
																	value: v.title,
																	label: v.title,
																})
															)}
															selected={dropDownPage}
															textField={
																<Autocomplete.TextField
																	placeholder="Select Display Page"
																	ariaAutocomplete={
																		false
																	}
																/>
															}
															onSelect={selected =>
																setDropDownPage(
																	selected
																)
															}
														/>
														<div>
															{selectedTagMarkup.length >
																0 && (
																	<LegacyStack>
																		{
																			selectedTagMarkup
																		}
																	</LegacyStack>
																)}
														</div>
													</LegacyStack>
												)}
											</div>
										)}
									</div>
								</Card>
							</BlockStack>
							<BlockStack gap={200}>
								<Text as="p">Where should the playlist appear?</Text>
								<ButtonGroup variant="segmented" fullWidth>
									<Button
										variant={formData?.displayDevice === "Mobile" ? "primary" : "secondary"}
										onClick={() =>
											handleDisplayDeviceChange("Mobile")
										}
									>
										<div
											style={{
												display: "flex",
												columnGap: "6px",
												alignItems: "center",
											}}
										>
											Mobile
										</div>
									</Button>
									<Button
										variant={formData?.displayDevice === "Desktop" ? "primary" : "secondary"}
										onClick={() =>
											handleDisplayDeviceChange("Desktop")
										}
									>
										<div
											style={{
												display: "flex",
												columnGap: "6px",
												alignItems: "center",
											}}
										>
											Desktop
										</div>
									</Button>
									<Button
										variant={formData?.displayDevice === "Both" ? "primary" : "secondary"}
										onClick={() =>
											handleDisplayDeviceChange("Both")
										}
									>
										<div
											style={{
												display: "flex",
												columnGap: "6px",
												alignItems: "center",
											}}
										>
											Both
										</div>
									</Button>
								</ButtonGroup>
							</BlockStack>
							<BlockStack gap={200}>
								<InlineStack gap={100}>
									<Text as="p">Choose a display option for your playlist</Text>
									<Tooltip width="wide"
										content={
											<ul>
												<li>
													<strong>Full:</strong>The full-length videos will be displayed, offering a complete viewing experience.
												</li>
												<li>
													<strong>Short:</strong>A condensed version of the videos will be shown, allowing for faster loading and a quicker user experience.
												</li>
											</ul>
										}
									>
										<Icon source={AlertCircleIcon} tone="base" />
									</Tooltip>
								</InlineStack>
								<ButtonGroup variant="segmented" fullWidth>
									<Button
										variant={formData?.isFullVideoVisible === true ? "primary" : "secondary"}
										onClick={() =>
											handleFormChange(true, "isFullVideoVisible")
										}
									>
										Full
									</Button>
									<Button
										variant={formData?.isFullVideoVisible === false ? "primary" : "secondary"}
										onClick={() =>
											handleFormChange(false, "isFullVideoVisible")
										}
									>
										Short
									</Button>
								</ButtonGroup>
							</BlockStack>
							<div className="padding-top-bottom-12">
								<div
									style={{
										display: "flex",
										columnGap: "6px",
										marginBottom: "6px",
									}}
								>
									<Text as="p">Display Priority</Text>
									<Tooltip content="Lower numbers appear first. Priority 1 will show at the top.">
										<Icon
											source={AlertCircleIcon}
											tone="base"
										/>
									</Tooltip>
								</div>
								<Select
									options={options2}
									onChange={value =>
										handleFormChange(value, "priority")
									}
									value={formData.priority}
								/>
							</div>
						</div>
					</Grid.Cell>
					<Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 4, lg: 8, xl: 8 }}>
						<div
							style={{
								height: "calc(100vh - 200px)",
								padding: "16px",
								overflowY: "auto",
								scrollbarWidth: "none",
							}}
						>
							<BlockStack>
								<Text as="p">Layout</Text>
								<Grid gap={200}>
									{layoutData?.map((item, index) => {
										const isCarousel = item?.view === "Carousel View";
										return (
											<Grid.Cell columnSpan={{ xs: 6, sm: 2, md: 2, lg: 4, xl: 4 }} key={index}>
												<div
													key={index}
													className={`galleryType-item ${selectedMode === item?.view ? "active" : ""}`} 
													onClick={() => handleModeChange(item?.view)}
													style={{
														cursor: 'pointer',
														transition: 'all 0.3s ease',
														transform: 'scale(1)',
														borderRadius: '8px',
														padding: '8px'
													}}
													onMouseEnter={(e) => {
														e.currentTarget.style.transform = 'scale(1.01)';
														e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
														setOpenPreviewButton({open: true, index: index});
													}}
													onMouseLeave={(e) => {
														e.currentTarget.style.transform = 'scale(1)';
														e.currentTarget.style.boxShadow = 'none';
														setOpenPreviewButton({open: false, index: index});
													}}
												>
													{isCarousel && (
														<div
															style={{
																position: 'absolute',
																top: '-12px',
																right: '8px',
																zIndex: 1
															}}
														>
															<Badge tone="info-strong">Recommended</Badge>
														</div>
													)}
													{(openPreviewButton?.open && (openPreviewButton?.index == index)) &&
														<div
															onClick={() => setOpenPreviewModal({ isOpen: true, data: item?.video })}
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
														</div>
													}
													<img 
														src={item?.image} 
														style={{width: "100%", opacity: (openPreviewButton?.open && (openPreviewButton?.index == index)) ? "0.3" : "1"}}
													/>
													<Text variant="headingXs">{item?.name}</Text>
												</div>
											</Grid.Cell>
										)
									})}
								</Grid>
							</BlockStack>
							<div className="addReelPopup-button-wrapper" style={{ marginTop: "20px" }}>
								<BlockStack gap={200}>
									<InlineStack align="end">
										<Button onClick={showAddReelPopup}>
											Attach Reel
										</Button>
									</InlineStack>
									<DndProvider backend={HTML5Backend}>
										<Box borderColor="border" borderWidth="025" borderRadius="200">
											{selectedReels?.map((reel, index) => (
												<DraggableReel
													key={reel._id}
													reel={reel}
													index={index}
													moveReel={moveReel}
													removeReel={removeReel}
												/>
											))}
										</Box>
									</DndProvider>
								</BlockStack>
							</div>
						</div>
					</Grid.Cell>
				</Grid>
				
				<div
					style={{
						display: "flex",
						justifyContent: "end",
						padding: "8px 15px",
						borderTop: "1px solid #e3e3e3",
					}}
				>
					<Button variant="primary" onClick={handleSave} disabled={loading === "save"} loading={loading === "save" && <Spinner />}>
						Save
					</Button>
				</div>
			</Card>

			<AttachedReelPopup
				reels={reels}
				isAttachedReelPopupOpen={isAttachedReelPopupOpen}
				setIsAttachedReelPopupOpen={setIsAttachedReelPopupOpen}
				onSelectionChange={handleSelectedReels}
				initialSelectedIds={initialSelectedIds}
				initialSelectedReels={selectedReels}
				reelPagination={reelPagination}
				getReels={getReels}
			/>
			<VideoViewer
				openPreviewModal={openPreviewModal}
				setOpenPreviewModal={setOpenPreviewModal}
			/>
		</Page>
	)
}

export default AddNewPlaylist


function DraggableReel({ reel, index, moveReel, removeReel }) {
	const boxRef = useRef(null)
	const [openPreviewButton, setOpenPreviewButton] = useState({open: false, index: null});
	const [openPreviewModal, setOpenPreviewModal] = useState({isOpen: false, data: null});

	const [{ isDragging }, drag, preview] = useDrag({
		type: ItemType,
		item: { index },
		collect: (monitor) => ({
			isDragging: monitor.isDragging(),
		}),
	})

	const [, drop] = useDrop({
		accept: ItemType,
		hover: (draggedItem) => {
			if (draggedItem.index !== index) {
				moveReel(draggedItem.index, index)
				draggedItem.index = index
			}
		},
	})

	useEffect(() => {
		if (boxRef.current) {
			preview(boxRef.current)
		}
	}, [preview])

	const dragStyles = {
		border: isDragging ? '1px solid #007aff' : 'none',
		boxShadow: isDragging ? '0 4px 10px rgba(0, 0, 0, 0.2)' : 'none',
		backgroundColor: isDragging ? '#f0f0f0' : 'transparent',
		borderRadius: '8px',
		transition: 'all 150ms ease',
	}

	return (
		<div ref={drop}>
			<div ref={boxRef} style={dragStyles}>
				<Box padding={200} borderColor="border" borderBlockEndWidth="025" background="bg-subdued">
					<div style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
						<div ref={drag} style={{ cursor: "grab" }}>
							<Icon source={DragHandleIcon} tone="base" />
						</div>
						
						<div 
							className="playlist-video-wrapper"
							style={{position: "relative"}}
							onMouseEnter={() => {
								setOpenPreviewButton({open: true, index: index});
							}}
							onMouseLeave={() => {
								setOpenPreviewButton({open: false, index: null});
							}}
						>
							{(openPreviewButton?.open && (openPreviewButton?.index == index)) &&
								<div
									style={{
										position: 'absolute',
										zIndex: 5,
										top: 0,
										left: 0,
										right: 0,
										bottom: 0,
										margin: "auto",
										width: "15px",
										height: "15px",
									}}
								>
									<Button size=""
										onClick={(e) => {
											e.stopPropagation();
											setOpenPreviewModal({ isOpen: true, data: reel?.reelUploadLink })}
										}
									>
										<InlineStack gap={100} blockAlign="center">
											<Icon source={ViewIcon} />
										</InlineStack>
									</Button>
								</div>
							}
							<video
								src={reel?.trimmedVideoUploadLink}
								style={{
									width: "100%",
									height: "100%",
									objectFit: "cover",
									borderRadius: "6px",
									opacity: openPreviewButton?.index == index ? "0.3" : "1"
								}}
							/>
						</div>
						
						<p
							style={{ 
								width: "calc(100% - 150px)",
								overflow: "hidden",
								textOverflow: "ellipsis",
								whiteSpace: "nowrap"
							}}
						>
							{reel.reelTitle}
						</p>
						<div onClick={() => removeReel(reel._id)} style={{ cursor: "pointer", width: "30px" }}>
							<Icon source={DeleteIcon} tone="critical" />
						</div>
					</div>
				</Box>
			</div>
			<ReelViewer
				openPreviewModal={openPreviewModal}
				setOpenPreviewModal={setOpenPreviewModal}
			/>
		</div>
	)
}