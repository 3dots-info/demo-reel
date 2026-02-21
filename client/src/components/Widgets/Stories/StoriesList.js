// React Imports
import React, { useCallback, useEffect, useRef, useState } from "react"

// Shopify Imports
import {
	ActionList,
	Badge,
	Button,
	ButtonGroup,
	Card,
	Combobox,
	Divider,
	EmptyState,
	Icon,
	IndexTable,
	Popover,
	Text,
	useBreakpoints,
	useIndexResourceState, Tooltip,
	Banner,
	BlockStack,
	InlineGrid,
	InlineStack,
	Page,
	Grid,
	TextField,
	Box
} from "@shopify/polaris"

// Shopify Icons
import {
	ArrowLeftIcon,
	DeleteIcon,
	DuplicateIcon,
	EditIcon,
	MenuVerticalIcon,
	PlusIcon,
	SearchIcon,
	XIcon,
} from "@shopify/polaris-icons"
import noStoryLogo from "../../../assets/accordionSvg/noStoryLogo.svg"

// Third Party Imports
import { useNavigate } from "react-router-dom"
import { useShop } from "../../../services/ShopContext"

// Custom Component
import { handleErrorResponse, useToastHandler } from "../../../services/ApiMesaageHandling"
import useApi from "../../../CustComponent/Api"
import { usePlan } from "../../../services/PlanContext"
import { useAppData } from "../../../services/AppDataProvider"

const StoriesList = () => {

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
	const { Apicall } = useApi();
	const shopName = useShop()
	const { selectedPlans, getSelectedPlan } = usePlan()
	const showToast = useToastHandler();
	const { contextValue, setContextValue } = useAppData();

	// State
	const [searchValue, setSearchValue] = useState(contextValue?.widget?.stories?.search)
	const [popoverActive, setPopoverActive] = useState(false)
	const [popoverStories, setPopoverStories] = useState(false)
	const [page, setPage] = useState(1)
	const [displayonFilterText, setDisplayonFilterText] = useState(contextValue?.widget?.stories?.display_on)
	const [storyFilterText, setStoryFilterText] = useState(contextValue?.widget?.stories?.status)
	const [stories, setStories] = useState([])
	const [paginations, setPaginations] = useState({})
	const [activePopoverId, setActivePopoverId] = useState(null)
	const [isCheckboxDeletePopupOpen, setIsCheckboxDeletePopupOpen] =
		useState(false)
	const [isDeletePopupOpen, setIsDeletePopupOpen] = useState(false)
	const [selectedIds, setSelectedIds] = useState([])
	const [storydToDelete, setStorydToDelete] = useState(null)
	const [loading, setLoading] = useState(false)
	const [isPublish, setIsPublish] = useState(false)
	const [isStatusPopupOpen, setIsStatusPopupOpen] = useState(false)
	const [playlistIdToChangeStatus, setPlaylistIdToChangeStatus] = useState(null)
	const timeoutRef = useRef(null);
	const [loader, setLoader] = useState(false)

	const togglePopoverDisplay = useCallback(
		() => setPopoverActive(popoverActive => !popoverActive),
		[]
	)
	const togglePopoverStories = useCallback(
		() => setPopoverStories(popoverStories => !popoverStories),
		[]
	)

	const handleDisplayonPopover = value => {
        setContextValue((pre) => ({...pre, widget: {...pre?.widget, stories: {...pre?.widget?.stories, display_on: value}}}))
		setDisplayonFilterText(value)
		setPage(1)
		togglePopoverDisplay()
	}

	const handleStoryPopover = value => {
        setContextValue((pre) => ({...pre, widget: {...pre?.widget, stories: {...pre?.widget?.stories, status: value}}}))
		setStoryFilterText(value)
		setPage(1)
		togglePopoverStories()
	}

	const fetchStorieslists = async () => {
		setLoader("stories")
		try {
			const { data, status, error } = await Apicall(`story-playlist/get-playlist/${shopName}?displayPage=${displayonFilterText}&status=${storyFilterText}&page=${page}&limit=${10}&search=${searchValue}`, "GET");
			if (status) {
				setStories(data.data)
				setPaginations(data.pagination)

				if (data.data.length === 0 && page > 1) {
					setPage(page - 1)
				}
			} else {
				handleErrorResponse(error);
			}
		} catch (error) {
			handleErrorResponse(error);
		} finally {
			setLoader("")
		}
	}

	useEffect(() => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
		
        timeoutRef.current = setTimeout(() => {
            fetchStorieslists();
        }, 1000);
	}, [page, displayonFilterText, storyFilterText, searchValue])

	useEffect(() => {
		getSelectedPlan()
	}, [])

	const handleSearchChange = value => {
        setContextValue((pre) => ({...pre, widget: {...pre?.widget, stories: {...pre?.widget?.stories, search: value}}}))
		setPage(1);
		setSearchValue(value)
	}

	const toggleActive = useCallback(id => {
		setActivePopoverId(prevId => (prevId === id ? null : id))
	}, [])

	const hideModal = () => {
		setIsDeletePopupOpen(false)
		setIsCheckboxDeletePopupOpen(false)
		setStorydToDelete(null)
	}

	const handleStatusPopup = (status, id) => {
		setPlaylistIdToChangeStatus(id)
		setIsStatusPopupOpen(true)
		setIsPublish(status)
	}

	const hideStatusPopup = () => {
		setIsStatusPopupOpen(false)
	}

	const handelStatusUpdate = async id => {
		try {
			const { data, status, error } = await Apicall(`story-playlist/status-update/${id}`, "PUT", {
				isPublish: isPublish,
			});

			if (status) {
				showToast(data.message)
				fetchStorieslists()
			} else {
				handleErrorResponse(error)
			}
		} catch (error) {
			console.error(
				"Error updating status:",
				error.response?.data || error.message
			)
			handleErrorResponse(error)
		} finally {
			setIsStatusPopupOpen(false)
		}
	}

	const StatusPopup = () => {
		return (
			<div className="modal-overlay">
				<div className="modal">
					<div
						className="title-bar"
						style={{ backgroundColor: "#ffcc00" }}
					>
						<Text variant="headingMd" as="h6">
							Change Stories Status
						</Text>
						<div className="close-btn" onClick={hideStatusPopup}>
							<Icon source={XIcon} />
						</div>
					</div>
					<div
						className="modal-body d-flex flex-direction"
						style={{ rowGap: "16px" }}
					>
						<Text variant="headingMd" as="h6">
							Are you sure you want to change status of Stories ?
						</Text>
						<ButtonGroup>
							<Button
								variant="primary"
								onClick={() =>
									handelStatusUpdate(playlistIdToChangeStatus)
								}
							>
								Yes
							</Button>
							<Button onClick={hideStatusPopup}>No</Button>
						</ButtonGroup>
					</div>
				</div>
			</div>
		)
	}

	const handleDeletePopup = id => {
		setStorydToDelete(id)
		setIsDeletePopupOpen(true)
		toggleActive(id)
	}

	const resourceIDResolver = stories => {
		return stories._id
	}

	const {
		selectedResources,
		allResourcesSelected,
		handleSelectionChange: originalHandleSelectionChange,
		clearSelection,
	} = useIndexResourceState(stories, {
		resourceIDResolver,
	})

	const handleSelectionChange = (
		selectionType,
		isSelecting,
		selection,
		_position
	) => {
		setActivePopoverId(null)
		originalHandleSelectionChange(
			selectionType,
			isSelecting,
			selection,
			_position
		)
	}

	useEffect(() => {
		if (selectedResources.length > 0) {
			setSelectedIds(selectedResources)
		} else {
			setSelectedIds([])
		}
	}, [selectedResources])

	const handleDuplicateStory = async ids => {
		setLoading(true)
		try {
			const payload = { ids: Array.isArray(ids) ? ids : [ids] }
			const { data, status, error } = await Apicall(`story-playlist/dublicate-story?shop=${shopName}`, "POST", payload);
			if (status) {
				showToast(data.message)
				fetchStorieslists()
				setSelectedIds([])
				handleSelectionChange([])
				clearSelection()
			} else {
				handleErrorResponse(error);
			}
		} catch (error) {
			handleErrorResponse(error)
		} finally {
			setLoading(false)
		}
	}

	const handleDeleteSingleStory = async ids => {
		setLoading(true)
		try {
			const payload = { ids: Array.isArray(ids) ? ids : [ids] }
			const { data, status, error } = await Apicall(`story-playlist/delete/?shop=${shopName}`, "DELETE", payload);

			if (status) {
				showToast(data.message)
				setLoading(false)
				hideModal()
				toggleActive(ids)
				fetchStorieslists()
				setSelectedIds([])
				clearSelection()
			} else {
				handleErrorResponse(error);
			}
		} catch (error) {
			console.error(
				"Error deleting reel:",
				error.response?.data || error.message
			)
			handleErrorResponse(error)
		} finally {
			setLoading(false)
		}
	}

	const handleEditStory = id => {
		navigate(`/widgets/stories/edit_story/${id}`)
	}

	const checkboxDuplicate = () => {
		handleDuplicateStory(selectedIds)
		setSelectedIds([])
	}

	const checkboxDelete = () => {
		setIsCheckboxDeletePopupOpen(true)
	}

	const handleCopy = playlistWidgetId => {
		navigator.clipboard
			.writeText(playlistWidgetId)
			.then(() => {
				const textElement = document.getElementById(
					`playlist-${playlistWidgetId}`
				)
				if (textElement) {
					const range = document.createRange()
					range.selectNodeContents(textElement)
					const selection = window.getSelection()
					selection.removeAllRanges()
					selection.addRange(range)
				}
			})
			.catch(error => console.error("Error copying to clipboard:", error))
	}

	const storyData = stories?.map(
		(item, index) => (
			<IndexTable.Row
				id={item._id}
				key={item._id}
				position={index}
				selected={selectedResources.includes(item._id)}
                onClick={() => handleEditStory(item._id)}
			>
				<IndexTable.Cell>{item.title}</IndexTable.Cell>
				<IndexTable.Cell>
					{item.displayOn.length === 1 && item.otherPage.length === 0 ? (
						<>{item.displayOn[0]}</>
					) : item.otherPage.length === 1 && item.displayOn.length === 0 ? (
						<>{item.otherPage[0]}</>
					) : (
						<Tooltip content={item.displayOn.concat(item.otherPage).join(", ")}>
							<Text as="span">Multiple Pages</Text>
						</Tooltip>
					)}
				</IndexTable.Cell>
				<IndexTable.Cell> {item.priority}</IndexTable.Cell>
				<IndexTable.Cell>
					<div
						style={{
							display: "flex",
							columnGap: "15px",
						}}
					>
						<div id={`playlist-${item.storyWidgetId}`}>
							{item.storyWidgetId}
						</div>
						<div
							style={{ cursor: "pointer" }}
							onClick={e => {
								e.stopPropagation()
								handleCopy(item.storyWidgetId)
							}}
						>
							<Icon source={DuplicateIcon} />
						</div>
					</div>
				</IndexTable.Cell>
				<IndexTable.Cell>
					<div
						className="status-btn-wrapper"
						style={{ display: "flex", justifyContent: "start" }}
					>
						<ButtonGroup variant="segmented">
							<Button
								pressed={item.isPublish === true}
								onClick={e => {
									e.stopPropagation()
									if (!item.isPublish)
										handleStatusPopup(true, item._id)
								}}
							>
								{item.isPublish ? "Published" : "Publish"}
							</Button>
							<Button
								className="draft-btn"
								pressed={item.isPublish === false}
								onClick={e => {
									e.stopPropagation()
									if (item.isPublish)
										handleStatusPopup(false, item._id)
								}}
							>
								Draft
							</Button>
						</ButtonGroup>
					</div>
				</IndexTable.Cell>
				{/* <IndexTable.Cell>
					<div style={{ cursor: "pointer" }}>
						<Popover
							active={activePopoverId === item._id}
							activator={
								<div
									onClick={e => {
										e.stopPropagation()
										if (
											selectedIds &&
											selectedIds.length > 0
										) {
										} else {
											toggleActive(item._id)
										}
									}}
								>
									<Icon
										source={MenuVerticalIcon}
										tone="base"
									/>
								</div>
							}
							autofocusTarget="first-node"
							onClose={() => setActivePopoverId(null)}
						>
							<ActionList
								actionRole="menuitem"
								items={[
									{
										content: "Edit",
										icon: EditIcon,
										onAction: () =>
											handleEditStory(item._id),
									},
									{
										content: "Duplicate",
										icon: DuplicateIcon,
										onAction: () =>
											handleDuplicateStory(item._id),
									},
									{
										content: "Delete",
										icon: DeleteIcon,
										onAction: () =>
											handleDeletePopup(item._id),
									},
								]}
							/>
						</Popover>
					</div>
				</IndexTable.Cell> */}
			</IndexTable.Row>
		)
	)

	const DeletePopup = () => {
		if (!storydToDelete) return null
		return (
			<div className="modal-overlay">
				<div className="modal">
					<div
						className="title-bar"
						style={{ color: "#fff", backgroundColor: "#E51C00" }}
					>
						<Text variant="headingMd" as="h6">
							Delete Story
						</Text>
						<div className="close-btn" onClick={hideModal}>
							<Icon source={XIcon} />
						</div>
					</div>
					<div
						className="modal-body d-flex flex-direction"
						style={{ rowGap: "16px" }}
					>
						<Text variant="headingMd" as="h6">
							Are you sure you want to delete this Story ?
						</Text>
						<ButtonGroup>
							<Button
								onClick={() =>
									handleDeleteSingleStory(storydToDelete)
								}
							>
								Yes
							</Button>
							<Button variant="primary" onClick={hideModal}>
								No
							</Button>
						</ButtonGroup>
					</div>
				</div>
			</div>
		)
	}

	const CheckboxDeletePopup = () => {
		return (
			<div
				className="modal-overlay"
				style={{ pointerEvents: loading ? "none" : "auto" }}
			>
				<div className="modal">
					<div
						className="title-bar"
						style={{ color: "#fff", backgroundColor: "#E51C00" }}
					>
						<Text variant="headingMd" as="h6">
							{" "}
							Delete Story
						</Text>
						<div className="close-btn" onClick={hideModal}>
							<Icon source={XIcon} />
						</div>
					</div>
					<div
						className="modal-body d-flex flex-direction"
						style={{ rowGap: "16px" }}
					>
						<Text variant="headingMd" as="h6">
							{" "}
							Are you sure you want to delete Story ?{" "}
						</Text>
						<ButtonGroup>
							<Button
								variant="primary"
								onClick={() =>
									handleDeleteSingleStory(selectedIds)
								}
								loading={loading}
							>
								{" "}
								Yes{" "}
							</Button>
							<Button onClick={hideModal}> No </Button>
						</ButtonGroup>
					</div>
				</div>
			</div>
		)
	}

	return (
		<Page
			title="Stories" 
			backAction={{onAction : () => navigate("/widgets")}} 
			titleMetadata={<Badge>{stories?.length} Stories</Badge>}
			primaryAction={selectedPlans?.s_reached ?
				<Tooltip content="Plan limit reached. Upgrade your plan to create more stories.">
					<Button variant="primary" 
						disabled={selectedPlans?.s_reached ? true : false} 
						icon={PlusIcon}
					>
						Add Story
					</Button>
				</Tooltip> :
				<Button variant="primary" 
					disabled={selectedPlans?.s_reached ? true : false} 
					onClick={() => navigate("/widgets/stories/add_newstory")}
					icon={PlusIcon}
				>
					Add Story
				</Button>
			}
		>
			<BlockStack gap={200}>
				{selectedPlans?.s_reached && (
					<Banner
						title="Limit Reached"
						tone="warning"
						action={{content: 'Upgrade plan', onAction : () => navigate("/pricing"), variant: 'primary'}}
						>
						<p>Your current plan allows you to create only 1 Story widget. Upgrade your plan to add more Story widget</p>
					</Banner>
				)}
				<Card padding={0}>
					<Divider />
					<div
						style={{
							padding: "8px 16px",
							borderBottom: "1px solid #E0E0E0",
						}}
					>
						<Grid>
							<Grid.Cell columnSpan={{ xs: 6, sm: 2, md: 3, lg: 6, xl: 6 }}>
								<TextField
									label="Search :"
									type="search"
									placeholder="Filter by storie title"
									value={searchValue}
									onChange={handleSearchChange}
									prefix={<Icon source={SearchIcon} />}
									autoComplete="off"
								/>
							</Grid.Cell>
							<Grid.Cell columnSpan={{ xs: 6, sm: 4, md: 3, lg: 6, xl: 6 }}>
								<InlineStack gap={300} align="end">
									<BlockStack gap={200}>
										<Text as="span" variant="bodyMd" fontWeight="medium">Display On:</Text>
										<Box width="120px">
											<Popover
												fullWidth={false}
												active={popoverActive}
												activator={
													<Button
														fullWidth
														textAlign="start"
														onClick={togglePopoverDisplay}
														disclosure
													>
														{displayonFilterText}
													</Button>
												}
												autofocusTarget="first-node"
												onClose={togglePopoverDisplay}
											>
												<ActionList
													actionRole="menuitem"
													items={[
														{
															content: "All",
															onAction: () =>
																handleDisplayonPopover(
																	"All"
																),
														},
														{
															content: "Home Page",
															onAction: () =>
																handleDisplayonPopover(
																	"Home Page"
																),
														},
														{
															content: "Product Page",
															onAction: () =>
																handleDisplayonPopover(
																	"Product Page"
																),
														},
														{
															content: "Collection Page",
															onAction: () =>
																handleDisplayonPopover(
																	"Collection Page"
																),
														},
													]}
												/>
											</Popover>
										</Box>
									</BlockStack>
									
									<BlockStack gap={200} align="center" blockAlign="end">
										<Text as="span" variant="bodyMd" fontWeight="medium">Status:</Text>
										<Box width="120px">
											<Popover
												fullWidth
												active={popoverStories}
												activator={
													<Button
														fullWidth
														textAlign="start"
														onClick={togglePopoverStories}
														disclosure
													>
														{storyFilterText}
													</Button>
												}
												autofocusTarget="first-node"
												onClose={togglePopoverStories}
											>
												<ActionList
													actionRole="menuitem"
													items={[
														{
															content: "All",
															onAction: () =>
																handleStoryPopover("All"),
														},
														{
															content: "Published",
															onAction: () =>
																handleStoryPopover(
																	"Published"
																),
														},
														{
															content: "Draft",
															onAction: () =>
																handleStoryPopover("Draft"),
														},
													]}
												/>
											</Popover>
										</Box>
									</BlockStack>
								</InlineStack>
							</Grid.Cell>
						</Grid>
					</div>
					<Divider />

					<IndexTable
						condensed={useBreakpoints().smDown}
						itemCount={stories.length}
						selectedItemsCount={
							allResourcesSelected
								? "All"
								: selectedResources.length
						}
						headings={[
							{ title: "Title" },
							{ title: "Display On" },
							{ title: "Priority" },
							{ title: "Widget Id" },
							{ title: "Status" },
							// { title: "" },
						]}
						onSelectionChange={handleSelectionChange}
						pagination={
							paginations.totalRecords > 10
								? {
									hasNext:
										paginations.currentPage <
										paginations.totalPages,
									hasPrevious: page > 1,
									onNext: () => {
										setPage(page + 1)
									},
									onPrevious: () => {
										setPage(page - 1)
									},
								}
								: null
						}
						emptyState={
							<div
								style={{
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									height: "100%",
								}}
							>
								<EmptyState
									heading="No Stories Available"
									image={noStoryLogo}
								></EmptyState>
							</div>
						}
						loading={loader === "stories"}
						promotedBulkActions={[
                            {
                                content: `Delete ${selectedIds.length} Reel${selectedIds.length > 1 ? "s" : ""}`,
                                onAction: checkboxDelete,
                                destructive: true
                            },
                            {
                                content: `Duplicate ${selectedIds.length} Reel${selectedIds.length > 1 ? "s" : ""}`,
                                onAction: checkboxDuplicate,
                                loading: loading
                            },
                        ]}
					>
						{storyData}
					</IndexTable>
					{/* {selectedIds.length > 0 && (
						<div className="checkbox-delete-duplicate">
							<Card>
								<div
									style={{
										display: "flex",
										columnGap: "16px",
									}}
								>
									<Button onClick={checkboxDelete}>
										Delete
									</Button>
									<Button
										onClick={checkboxDuplicate}
										loading={loading}
									>
										Duplicate
									</Button>
								</div>
							</Card>
						</div>
					)} */}
				</Card>
			</BlockStack>
			{isDeletePopupOpen && <DeletePopup />}
			{isCheckboxDeletePopupOpen && <CheckboxDeletePopup />}
			{isStatusPopupOpen && <StatusPopup />}
		</Page>
	)
}

export default StoriesList
