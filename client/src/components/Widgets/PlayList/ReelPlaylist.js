// React Imports 
import React, { useState, useCallback, useEffect, useRef } from "react"

// Third Party Imports
import { useNavigate } from "react-router-dom"

// shopify Icons
import {
	ArrowLeftIcon,
	PlusIcon,
	MenuVerticalIcon,
	XIcon,
	DeleteIcon,
	DuplicateIcon,
	EditIcon,
	SearchIcon,
} from "@shopify/polaris-icons"
import {
	Icon,
	Text,
	ButtonGroup,
	Button,
	Card,
	IndexTable,
	Popover,
	ActionList,
	useBreakpoints,
	useIndexResourceState,
	Badge, Tooltip, Page, Banner,
	BlockStack,
	Spinner,
	Box,
	Combobox,
	InlineStack,
	InlineGrid,
	Grid,
	TextField
} from "@shopify/polaris"
import EmptyImage from "../../../assets/Empty_playlist.png"

// Custom Component
import { handleErrorResponse, useToastHandler } from "../../../services/ApiMesaageHandling"
import { useShop } from "../../../services/ShopContext"
import useApi from "../../../CustComponent/Api"
import { usePlan } from "../../../services/PlanContext"
import { useAppData } from "../../../services/AppDataProvider"

const ReelPlaylist = () => {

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
	const { contextValue, setContextValue } = useAppData();
	const showToast = useToastHandler();
	const { selectedPlans, getSelectedPlan } = usePlan()
	const { Apicall } = useApi();
	const navigate = useNavigate()

	// State
	const [loading, setLoading] = useState("")
	const [searchValue, setSearchValue] = useState(contextValue?.widget?.reel_playlist?.search)
	const [paginations, setPaginations] = useState({})
	const [page, setPage] = useState(contextValue?.widget?.reel_playlist?.currentPage)
	const [playlists, setPlaylists] = useState([])
	const [isDeletePopupOpen, setIsDeletePopupOpen] = useState(false)
	const [isCheckboxDeletePopupOpen, setIsCheckboxDeletePopupOpen] = useState(false)
	const [isStatusPopupOpen, setIsStatusPopupOpen] = useState(false)
	const [playlistIdToDelete, setPlaylistIdToDelete] = useState(null)
	const [playlistIdToChangeStatus, setPlaylistIdToChangeStatus] = useState(null)
	const [deleteloading, setDeleteLoading] = useState(false)
	const [duplicateloading, setDuplicateLoading] = useState(false)
	const [isPublish, setIsPublish] = useState(false)
	const [statusFilter, setStatusFilter] = useState(false)
	const [displayOnFilter, setDisplayOnFilter] = useState(false)
	const [disOnFilter, setDisOnFilter] = useState(false)
	const [statusFilterText, setStatusFilterText] = useState(contextValue?.widget?.reel_playlist?.status)
	const [statusFilterDisplay, setStatusFilterDisplay] = useState(contextValue?.widget?.reel_playlist?.type)
	const [displayOnFilterText, setDisplayOnFilterText] = useState(contextValue?.widget?.reel_playlist?.display_on)
	const shopName = useShop()
	const timeoutRef = useRef(null);
	const limit = 10

	const hideModal = () => {
		setIsDeletePopupOpen(false)
		setIsCheckboxDeletePopupOpen(false)
		setPlaylistIdToDelete(null)
	}

	const handleDeletePopup = id => {
		setPlaylistIdToDelete(id)
		setIsDeletePopupOpen(true)
		toggleActive(id)
	}

	const fetchPlaylists = async () => {
		setLoading("playlist")
		try {
			const { data, status } = await Apicall(`play-list/get-playlist/${shopName}?page=${page}&limit=${limit}&status=${statusFilterText}&displayPage=${displayOnFilterText}&playListType=${statusFilterDisplay}&search=${searchValue}`, "GET");

			if (status) {
				setPlaylists(data.data)
				setPaginations(data.pagination)

				if (data.data.length === 0 && page > 1) {
					setPage(page - 1)
				}
			}
		} catch (error) {
			console.error(
				"Error fetching playlists:",
				error.response?.data || error.message
			)
		} finally {
			setLoading("")
		}
	}

	useEffect(() => {
		fetchPlaylists()
	}, [page, statusFilterText, displayOnFilterText, statusFilterDisplay])

	useEffect(() => {
		if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
		
        timeoutRef.current = setTimeout(() => {
            fetchPlaylists();
        }, 1000);
	}, [searchValue])

	useEffect(() => {
		getSelectedPlan()
	}, [])

	const statusPopoverActive = () =>
		setStatusFilter(statusFilter => !statusFilter)
	const displayOnPopoverActive = () =>
		setDisplayOnFilter(displayOnFilter => !displayOnFilter)
	const disOnPopoverActive = () =>
		setDisOnFilter(disOnFilter => !disOnFilter)

	const handleStatusPopover = value => {
        setContextValue((pre) => ({...pre, widget: {...pre?.widget, reel_playlist: {...pre?.widget?.reel_playlist, status: value}}}))
		setStatusFilterText(value)
		setPage(1)
		statusPopoverActive()
	}

	const handleDisplayPopover = value => {
        setContextValue((pre) => ({...pre, widget: {...pre?.widget, reel_playlist: {...pre?.widget?.reel_playlist, type: value}}}))
		setStatusFilterDisplay(value)
		setPage(1)
		disOnPopoverActive()
	}

	const handleDisplayOnPopover = value => {
        setContextValue((pre) => ({...pre, widget: {...pre?.widget, reel_playlist: {...pre?.widget?.reel_playlist, display_on: value}}}))
		setDisplayOnFilterText(value)
		setPage(1)
		displayOnPopoverActive()
	}

	const handleSearchChange = value => {
        setContextValue((pre) => ({...pre, widget: {...pre?.widget, reel_playlist: {...pre?.widget?.reel_playlist, search: value}}}))
		setPage(1);
		setSearchValue(value)
	}

	const statusActivator = (
		<Button
			onClick={statusPopoverActive}
			textAlign="start"
			fullWidth
			disclosure
		>
			{" "}
			{statusFilterText}{" "}
		</Button>
	)

	const statusDisplay = (
		<Button
			onClick={disOnPopoverActive}
			textAlign="start"
			fullWidth
			disclosure
		>
			{" "}
			{statusFilterDisplay}{" "}
		</Button>
	)

	const displayOnActivator = (
		<Button
			onClick={displayOnPopoverActive}
			textAlign="start"
			fullWidth
			disclosure
		>
			{" "}
			{displayOnFilterText}{" "}
		</Button>
	)

	const resourceIDResolver = (playlists) => {
		return playlists._id;
	};

	const { selectedResources, allResourcesSelected, handleSelectionChange: originalHandleSelectionChange, clearSelection }
		= useIndexResourceState(playlists, {
			resourceIDResolver,
		});

	const handleSelectionChange = (selectionType, isSelecting, selection, _position) => {
		setActivePopoverId(null);
		originalHandleSelectionChange(selectionType, isSelecting, selection, _position);
	};

	useEffect(() => {
		if (selectedResources.length > 0) {
			setSelectedIds(selectedResources);
		} else {
			setSelectedIds([])
		}
	}, [selectedResources]);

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
			const { data, status, error } = await Apicall(`play-list/status-update/${id}`, "PUT", { isPublish: isPublish });
			if (status) {
				showToast(data.message)
				fetchPlaylists()
			} else {
				handleErrorResponse(error)
			}
		} catch (error) {
			console.error("Error updating playlist status:", error);
			handleErrorResponse(error);
		} finally {
			setIsStatusPopupOpen(false)
		}
	}

	const handleEditPlaylist = id => {
		navigate(`/widgets/add_new_playlist/${id}`)
	}

	const handleDeleteSingleReel = async ids => {
		setDeleteLoading(true)
		try {
			const payload = { ids: Array.isArray(ids) ? ids : [ids] }
			const { data, status, error } = await Apicall(`play-list/delete?shop=${shopName}`, "DELETE", payload);

			if (status) {
				showToast(data.message)
				fetchPlaylists();
				setSelectedIds([]);
				clearSelection();
				toggleActive("")
				hideModal()
			} else {
				handleErrorResponse(error || "Failed to delete playlists.");
			}
		} catch (error) {
			handleErrorResponse(error)
		} finally {
			setDeleteLoading(false)
		}
	}

	const handleDuplicateReel = async ids => {
		setDuplicateLoading(true)
		try {
			const payload = { ids: Array.isArray(ids) ? ids : [ids] }
			const { data, status, error } = await Apicall(`play-list/duplicate-playlists?shop=${shopName}`, "POST", payload);
			if (status) {
				showToast(data.message)
				toggleActive("")
				fetchPlaylists()
				setSelectedIds([])
				handleSelectionChange([]);
				clearSelection()
			} else {
				showToast(error, true)
			}
		} catch (error) {
			console.error("Error duplicate reels:", error)
			showToast(error, true)
		} finally {
			setDuplicateLoading(false)
		}
	}

	const [activePopoverId, setActivePopoverId] = useState(null)

	const toggleActive = useCallback((id) => {
		setActivePopoverId(prevId => (prevId === id ? null : id))
	}, [])

	const [selectedIds, setSelectedIds] = useState([])

	const checkboxDelete = () => {
		setIsCheckboxDeletePopupOpen(true)
	}

	const checkboxDuplicate = () => {
		handleDuplicateReel(selectedIds)
		// setSelectedIds([])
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

	const DeletePopup = () => {
		if (!playlistIdToDelete) return null
		return (
			<div className="modal-overlay">
				<div className="modal">
					<div
						className="title-bar"
						style={{ color: "#fff", backgroundColor: "#E51C00" }}
					>
						<Text variant="headingMd" as="h6">
							Delete Playlist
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
							Are you sure you want to delete this Playlist ?
						</Text>
						<ButtonGroup>
							<Button variant="primary"
								onClick={() =>
									handleDeleteSingleReel(playlistIdToDelete)
								}
							>
								Yes
							</Button>
							<Button onClick={hideModal}>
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
				style={{ pointerEvents: deleteloading ? "none" : "auto" }}
			>
				<div className="modal">
					<div
						className="title-bar"
						style={{ color: "#fff", backgroundColor: "#E51C00" }}
					>
						<Text variant="headingMd" as="h6">
							{" "}
							Delete Playlist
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
							Are you sure you want to delete Playlist ?{" "}
						</Text>
						<ButtonGroup>
							<Button
								variant="primary"
								onClick={() =>
									handleDeleteSingleReel(selectedIds)
								}
								loading={deleteloading}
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

	const StatusPopup = () => {
		// if (!playlistIdToDelete) return null;
		return (
			<div className="modal-overlay">
				<div className="modal">
					<div
						className="title-bar"
						style={{ backgroundColor: "#ffcc00" }}
					>
						<Text variant="headingMd" as="h6">
							Change Playlist Status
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
							Are you sure you want to change status of Playlist ?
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

	const rowMarkup2 =
		playlists && playlists?.length > 0
			? playlists?.map(
				(
					{
						_id,
						playListName,
						playListType,
						playlistWidgetId,
						priority,
						displayOn,
						otherPage,
						isPublish,
					},
					index
				) => (
					<IndexTable.Row id={_id} key={_id} position={index} selected={selectedResources.includes(_id)} onClick={() => handleEditPlaylist(_id)}>
						<IndexTable.Cell>
							<Text variant="headingMd" as="h2">
								{playListName}
							</Text>
						</IndexTable.Cell>
						<IndexTable.Cell>
							{playListType}
						</IndexTable.Cell>
						<IndexTable.Cell>{priority}</IndexTable.Cell>
						<IndexTable.Cell>
							{displayOn.length === 1 && otherPage.length === 0 ? (
								<>{displayOn[0]}</>
							) : otherPage.length === 1 && displayOn.length === 0 ? (
								<>{otherPage[0]}</>
							) : (
								<Tooltip content={displayOn.concat(otherPage).join(", ")}>
									<Text as="span">Multiple Pages</Text>
								</Tooltip>
							)}
						</IndexTable.Cell>
						<IndexTable.Cell>
							<div
								style={{
									display: "flex",
									columnGap: "15px",
								}}
							>
								<div id={`playlist-${playlistWidgetId}`}>
									{playlistWidgetId}
								</div>
								<Tooltip content="Copied! Widget ID is now ready to paste into your theme or embed settings." dismissOnMouseOut preferredPosition="above">
									<div
										style={{ cursor: "pointer" }}
										onClick={(e) => {
											e.stopPropagation()
											handleCopy(playlistWidgetId)
										}}
									>
										<Icon source={DuplicateIcon} />
									</div>
								</Tooltip>
							</div>
						</IndexTable.Cell>
						<IndexTable.Cell>
							<div className="status-btn-wrapper">
								<ButtonGroup variant="segmented">
									<Button
										pressed={isPublish === true}
										onClick={(e) => {
											e.stopPropagation()
											if (!isPublish)
												handleStatusPopup(true, _id)
										}}
									>
										{isPublish ? "Published" : "Publish"}
									</Button>
									<Button
										className="draft-btn"
										pressed={isPublish === false}
										onClick={(e) => {
											e.stopPropagation()
											if (isPublish)
												handleStatusPopup(
													false,
													_id
												)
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
									active={activePopoverId === _id}
									activator={
										<div
											onClick={(e) => {
												e.stopPropagation()
												if (selectedIds && selectedIds.length > 0) {
												} else {
													toggleActive(_id);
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
													handleEditPlaylist(_id),
											},
											{
												content: "Duplicate",
												icon: DuplicateIcon,
												onAction: () =>
													handleDuplicateReel(
														_id
													),
											},
											{
												content: "Delete",
												icon: DeleteIcon,
												onAction: () =>
													handleDeletePopup(_id),
											},
										]}
									/>
								</Popover>
							</div>
						</IndexTable.Cell > */}
					</IndexTable.Row >
				)
			)
			: null

	const EmptyState = () => {
		return (
			<div
				style={{
					display: "flex",
					justifyContent: "center",
					alignItems: "center",
					height: "65vh",
				}}
			>
				<div style={{ width: "306px", textAlign: "center" }}>
					<div
						style={{
							width: "200px",
							maxWidth: "200px",
							margin: "0 auto 16px",
							height: "200px",
						}}
					>
						<img
							src={EmptyImage}
							alt=""
							width="100%"
							height="100%"
							style={{
								objectFit: "cover",
								objectPosition: "center",
							}}
						/>
					</div>
					<BlockStack gap={200}>
						<Text variant="headingLg" as="h6">
							{" "}
							No Playlists Yet!
						</Text>
						<Text as="h6">
							Create your first Reels Playlist to showcase videos in a carousel or grid format.
						</Text>
						<div>
							<Button variant="primary" disabled={selectedPlans.p_reached ? true : false} onClick={() => navigate("/widgets/add_new_playlist")} icon={PlusIcon}>Create New Playlist</Button>
						</div>
					</BlockStack>
				</div>
			</div>
		)
	}
	
	return (
		<Page title="Manage Reels Playlists" 
			backAction={{onAction : () => navigate("/widgets")}} 
			titleMetadata={<Badge>{playlists.length} Playlist Total</Badge>}
			primaryAction={
				selectedPlans.p_reached ?
				<Tooltip content="Plan limit reached. Upgrade your plan to create more playlists.">
					<Button variant="primary" 
						disabled={selectedPlans.p_reached ? true : false} 
						onClick={() => navigate("/widgets/add_new_playlist")} icon={PlusIcon}
					>
						New Playlist
					</Button>
				</Tooltip> :
				<Button variant="primary" 
					disabled={selectedPlans.p_reached ? true : false} 
					onClick={() => navigate("/widgets/add_new_playlist")} icon={PlusIcon}
				>
					New Playlist
				</Button>
			}
		>
			<BlockStack gap={200}>
				{selectedPlans.p_reached && (
					<Banner
						title="Limit Reached"
						tone="warning"
						action={{content: 'Upgrade plan', onAction : () => navigate("/pricing"), variant: 'primary'}}
					>
						<p>Your current plan allows you to create only 1 Playlist. Upgrade your plan to add more Playlist</p>
					</Banner>
				)}
				<div style={{ position: "relative" }}>
					<Card padding={0}>
						<div style={{ padding: '8px 16px', borderBottom: '1px solid #E0E0E0' }}>
							<Grid>
								<Grid.Cell columnSpan={{ xs: 6, sm: 2, md: 3, lg: 6, xl: 6 }}>
									<TextField
										label="Search :"
										type="search"
										placeholder="Filter by playlist title"
										value={searchValue}
										onChange={handleSearchChange}
										prefix={<Icon source={SearchIcon} />}
										autoComplete="off"
									/>
								</Grid.Cell>
								<Grid.Cell columnSpan={{ xs: 6, sm: 4, md: 3, lg: 6, xl: 6 }}>
									<InlineStack gap={300} align="end">
										<BlockStack gap={200}>
											<Text as="span" variant="bodyMd" fontWeight="medium">Status:</Text>
											<Box width="120px">
												<Popover
													fullWidth
													active={disOnFilter}
													activator={statusDisplay}
													autofocusTarget="first-node"
													onClose={disOnPopoverActive}
												>
													<ActionList
														actionRole="menuitem"
														items={[
															{
																content: "All",
																onAction: () =>
																	handleDisplayPopover(
																		"All"
																	),
															},
															{
																content: "Carousel View",
																onAction: () =>
																	handleDisplayPopover(
																		"Carousel View"
																	),
															},
															{
																content: "Grid View",
																onAction: () =>
																	handleDisplayPopover(
																		"Grid View"
																	),
															},
															{
																content: "Stacked View",
																onAction: () =>
																	handleDisplayPopover(
																		"Stacked View"
																	),
															},
														]}
													/>
												</Popover>
											</Box>
										</BlockStack>
										
										<BlockStack gap={200} align="center" blockAlign="end">
											<Text as="span" variant="bodyMd" fontWeight="medium">Sort by:</Text>
											<Box width="120px">
												<Popover
													fullWidth
													active={statusFilter}
													activator={statusActivator}
													autofocusTarget="first-node"
													onClose={statusPopoverActive}
												>
													<ActionList
														actionRole="menuitem"
														items={[
															{
																content: "All",
																onAction: () =>
																	handleStatusPopover(
																		"All"
																	),
															},
															{
																content: "Published",
																onAction: () =>
																	handleStatusPopover(
																		"Published"
																	),
															},
															{
																content: "Draft",
																onAction: () =>
																	handleStatusPopover(
																		"Draft"
																	),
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
						<IndexTable
							// condensed={useBreakpoints().smDown}
							itemCount={playlists.length}
							selectedItemsCount={
								allResourcesSelected ? "All" : selectedResources.length
							}
							headings={[
								{ title: "Playlist Title" },
								{ title: "Layout Type" },
								{ title: "Priority Order" },
								{ title: "Displayed On" },
								{ title: "Widget ID" },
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
                                        	setContextValue((pre) => ({...pre, widget: {...pre?.widget, reel_playlist: {...pre?.widget?.reel_playlist, currentPage: page + 1}}}))
										},
										onPrevious: () => {
											setPage(page - 1)
                                        	setContextValue((pre) => ({...pre, widget: {...pre?.widget, reel_playlist: {...pre?.widget?.reel_playlist, currentPage: page + 1}}}))
										},
									}
									: null
							}
							emptyState={<EmptyState />}
							loading={loading === "playlist" && <Spinner />}
							promotedBulkActions={[
								{
									content: `Delete ${selectedIds.length} Playlist${selectedIds.length > 1 ? "s" : ""}`,
									onAction: checkboxDelete,
									destructive: true,
									loading: deleteloading,
								},
								{
									content: `Duplicate ${selectedIds.length} Playlist${selectedIds.length > 1 ? "s" : ""}`,
									onAction: checkboxDuplicate,
									loading: duplicateloading,
								},
							]}
						>
							{rowMarkup2}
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
											loading={duplicateloading}
										>
											Duplicate
										</Button>
									</div>
								</Card>
							</div>
						)} */}
					</Card>
				</div>
			</BlockStack>
			{isDeletePopupOpen && <DeletePopup />}
			{isCheckboxDeletePopupOpen && <CheckboxDeletePopup />}
			{isStatusPopupOpen && <StatusPopup />}
		</Page>
	)
}

export default ReelPlaylist