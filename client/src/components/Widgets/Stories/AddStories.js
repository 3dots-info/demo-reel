// React Imports
import React, { useCallback, useEffect, useState } from "react"

// Shopify Imports
import {
    ActionList,
    Autocomplete,
    Bleed,
    Box,
    Button,
    Card,
    Checkbox,
    Combobox,
    Divider,
    EmptyState,
    Icon,
    IndexTable,
    InlineError,
    LegacyStack,
    Popover,
    Select,
    Tag,
    Text,
    TextField, ButtonGroup,
    Page,
    Grid
} from "@shopify/polaris"

// Icons
import {
    ArrowLeftIcon,
    DeleteIcon,
    EditIcon,
    MenuVerticalIcon,
    PlusIcon,
    SearchIcon,
} from "@shopify/polaris-icons"
import noStoryLogo from "../../../assets/accordionSvg/noStoryLogo.svg"

// Third Party Imports
import { useNavigate, useParams } from "react-router-dom"
import AttachedStoryPopup from "./AttachedStoryPopup"

// Custom Comonent
import { useShop } from "../../../services/ShopContext"
import useApi from "../../../CustComponent/Api"
import { handleErrorResponse3, useToastHandler } from "../../../services/ApiMesaageHandling"

// CSS
import "swiper/css"
import "swiper/css/navigation"

const AddStories = () => {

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
    const backendBaseUrl = process.env.REACT_APP_API_URL
    const shopName = useShop()
    const showToast = useToastHandler();
    const { Apicall } = useApi()

    // State
    const [isAttachedStoryPopupOpen, setIsAttachedStoryPopupOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [fetchData, setFetchData] = useState([])
    const [reels, setReels] = useState([])
    const [reelPagination, setReelPagination] = useState({})
    const [files, setFiles] = useState([])
    const [selectedReels, setSelectedReels] = useState([])
    const [addStory, setAddStory] = useState(false)
    const [searchValue, setSearchValue] = useState("")
    const [filteredItems, setFilteredItems] = useState([])
    const [selectedPages, setSelectedPages] = useState(["Home Page"])
    const [selectedItem, setSelectedItem] = useState(null)
    const [formData, setFormData] = useState({
        priority: "1",
        story: [],
        displayDevice: "Both",
    })
    const [activePopoverId, setActivePopoverId] = useState(null)
    const [cusStory, setCusStory] = useState({})
    const [checkBox, setCheckBox] = useState(false)
    const [dropDownPage, setDropDownPage] = useState([])
    const [pageData, setPageData] = useState([])

    const getCustomizeData = async () => {
        try {
            const response = await fetch(
                `${backendBaseUrl}/customize-design/configure-list?shop=${shopName}&path=stories`,
                {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                    },
                }
            )

            const data = await response.json() // Parse the response to JSON

            if (response.ok) {
                setCusStory(data?.data) // Set data if the response is successful
            } else {
                throw new Error(JSON.stringify(data)) // Handle errors if the response is not successful
            }
        } catch (error) {
            console.error("Error fetching customize data:", error)
            showToast(error, true) // Error handling callback function
        }
    }

    useEffect(() => {
        getCustomizeData()
    }, [])

    const toggleActive = useCallback(id => {
        setActivePopoverId(prevId => (prevId === id ? null : id))
    }, [])

        const getReels = async (page = 1, search = "", interaction = "") => {
            try {
                const response = await fetch(
                    `${backendBaseUrl}/reels-library/attach-reels-list/?shop=${shopName}&page=${page}&search=${search}&sortBy=${interaction}`,
                    {
                        method: "GET",
                        headers: {
                            "Content-Type": "application/json",
                        },
                    }
                )

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(JSON.stringify(data))
                }

                setReels(data?.data)
				setReelPagination(data?.pagination)
            } catch (error) {
                setReels([])
                console.error("Error fetching reels:", error)
                showToast(error, true)
            }
        }

    useEffect(() => {
        const fetchStory = async () => {
            try {
                if (!id) {
                    return
                }

                // const { data, status, error } = await Apicall(
                //     `reels-library/attach-reels-list/?shop=${shopName}&page=${page}&search=${search}&sortBy=${interaction}`,
                //     "GET"
                // )
                // if (status) {
                //     setReels(data?.data)
				//     setReelPagination(data?.pagination)
                // } else {
                //     setReels([])
                //     showToast(error, true)
                //     return
                // }

                const res = await fetch(`${backendBaseUrl}/story-playlist/get-playlist-id/${id}`)
                const resData = await res.json()

                setAddStory(true)

                const storyData = resData?.data || {}
                setFormData({
                    title: storyData.title || "",
                    story: storyData.stories || [],
                    priority: storyData.priority || "1",
                    displayDevice: storyData.displayDevice || "Both"
                })
                setSelectedPages(storyData.displayOn)
                setDropDownPage(storyData.otherPage || [])
                storyData.otherPage.length > 0 && setCheckBox(true)
            } catch (error) {
                showToast(error, true)
            }
        }

        fetchStory()
    }, [id])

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

    const showAddStoryPopup = () => {
        setSelectedItem([])
        setIsAttachedStoryPopupOpen(true)
    }

    const editStoryPopup = item => {
        setSelectedItem(item)
        setIsAttachedStoryPopupOpen(true)
    }

    const handleDeleteStory = id => {
        setFormData(prev => ({
            ...prev,
            story: prev.story.filter(story => story.id !== id),
        }))
    }

    const handleSubmit = async () => {
        const passData = new FormData()

        // Prepare stories data
        const processedStories = formData.story.map(({ id, thumbnail, selectedReels, ...rest }, index) => {
            if (thumbnail?.size) {
                passData.append(`stories[${index}][thumbnail]`, thumbnail)
            }
            let ids = [];
            if (selectedReels?.length) {
                selectedReels?.map((item) => {
                    if(typeof item === "string") {
                        ids.push(item)
                    } else if(typeof item === "object") {
                        ids.push(item?._id)
                    }
                })
            }
            return { ...rest, selectedReels: ids }
        })

        selectedPages.forEach((v, i) => {
            passData.append(`displayOn[${i}]`, v)
        })

        dropDownPage.forEach((v, i) => {
            passData.append(`otherPage[${i}]`, v)
        })

        passData.append("title", formData.title ?? "")
        passData.append("priority", formData.priority)
        passData.append("displayDevice", formData.displayDevice)
        passData.append("stories", JSON.stringify(processedStories))

        setLoading(true)

        try {
            const response = id
                ? await fetch(`${backendBaseUrl}/story-playlist/update/${id}?shop=${shopName}`, {
                      method: "PUT",
                      body: passData,
                  })
                : await fetch(`${backendBaseUrl}/story-playlist/create?shop=${shopName}`, {
                      method: "POST",
                      body: passData,
                  })

            const data = await response.json()

            // Handle the response
            if (response.ok) {
                showToast(data.message)
                setTimeout(() => {
                    setSelectedReels([]) // Clear selected reels
                    navigate("/widgets/stories")
                    setFormData([]) // Clear the form data
                }, 500)
            } else {
                throw new Error(data.message)
            }

            setLoading(false)
        } catch (error) {
            console.error("Error saving playlist:", error.message)
            showToast(error.message, true)
            setLoading(false)
        }
    }

    const handleFormChange = (value, name) => {
        setFormData({ ...formData, [name]: value })
    }

    const handleCheckboxChange = (label, isChecked) => {
        setSelectedPages(prev =>
            isChecked ? [...prev, label] : prev.filter(page => page !== label)
        )
    }

    const handleSearchChange = value => {
        setSearchValue(value)
        setFilteredItems(
            formData.story.filter(item =>
                item.highlightTitle.toLowerCase().includes(value.toLowerCase())
            )
        )
    }

    const handleTagRemove = tag => {
        setDropDownPage(prev => prev.filter(selectedTag => selectedTag !== tag))
    }

    const selectedTagMarkup = dropDownPage.map(option => {
        const tagLabel = pageData.find(item => item.value === option)?.label || option
        return (
            <Tag key={option} onRemove={() => handleTagRemove(option)}>
                {tagLabel}
            </Tag>
        )
    })

    const handleDisplayDeviceChange = (value) => {
		setFormData(prev => ({
			...prev,
			displayDevice: value
		}));
	};

    return (
        <Page
            title={id ? formData.title : "Create a New Story"}
            backAction={{ onAction: () => navigate(id ? "/widgets/stories" : "/widgets") }}
        >
            <Card padding={0}>
                <Grid>
                    <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 4, xl: 4 }}>
                        <div
                            style={{
                                height: "calc(100vh - 200px)",
                                padding: "16px",
                                backgroundColor: "#F3F3F3",
                                display: "flex",
                                flexDirection: "column",
                                gap: "1rem",
                                overflowY: "auto",
							    scrollbarWidth: "thin",
                            }}
                        >
                            <TextField
                                label="Title"
                                disabled={loading}
                                type="text"
                                autoComplete="title"
                                placeholder="Enter Story Title"
                                value={formData.title}
                                onChange={value => handleFormChange(value, "title")}
                            />
                            <div
                                className="padding-top-bottom-12 d-flex flex-direction"
                                style={{ rowGap: "16px" }}
                            >
                                <Text as="p">Display on</Text>
                                <Card>
                                    <div
                                        className="d-flex flex-direction"
                                        style={{
                                            gap: "10px",
                                            marginBottom: "8px",
                                        }}
                                    >
                                        <Checkbox
                                            label="Home Page"
                                            checked={selectedPages?.includes("Home Page")}
                                            onChange={checked =>
                                                handleCheckboxChange("Home Page", checked)
                                            }
                                            disabled={loading}
                                        />
                                        <Checkbox
                                            label="Collection Page"
                                            checked={selectedPages?.includes("Collection Page")}
                                            onChange={checked =>
                                                handleCheckboxChange("Collection Page", checked)
                                            }
                                            disabled={loading}
                                        />
                                        <Checkbox
                                            label="Product Page"
                                            checked={selectedPages?.includes("Product Page")}
                                            onChange={checked =>
                                                handleCheckboxChange("Product Page", checked)
                                            }
                                            disabled={loading}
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
                                            disabled={loading}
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
                                                            options={pageData.map(v => ({
                                                                value: v.title,
                                                                label: v.title,
                                                            }))}
                                                            selected={dropDownPage}
                                                            textField={
                                                                <Autocomplete.TextField
                                                                    placeholder="Select Display Page"
                                                                    ariaAutocomplete={false}
                                                                />
                                                            }
                                                            onSelect={selected =>
                                                                setDropDownPage(selected)
                                                            }
                                                        />
                                                        <div>
                                                            {selectedTagMarkup.length > 0 && (
                                                                <LegacyStack>
                                                                    {selectedTagMarkup}
                                                                </LegacyStack>
                                                            )}
                                                        </div>
                                                    </LegacyStack>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </Card>
                            </div>
                            <div className="padding-top-bottom-12 d-flex flex-direction"
                                style={{ rowGap: "16px" }}
                            >
                                <Text as="p">On which device would you like to display story?</Text>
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
                            </div>
                            <Select
                                label="Priority"
                                disabled={loading}
                                options={[
                                    { label: "1", value: "1" },
                                    { label: "2", value: "2" },
                                    { label: "3", value: "3" },
                                    { label: "4", value: "4" },
                                    { label: "5", value: "5" },
                                ]}
                                value={formData.priority}
                                onChange={value => handleFormChange(value, "priority")}
                            />
                        </div>
                    </Grid.Cell>
                    <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 4, lg: 8, xl: 8 }}>
                        <div
                            style={{
                                padding: "16px",
                                height: "calc(100vh - 200px)",
                                overflowY: "auto",
                                scrollbarWidth: "none",
                            }}
                        >
                            {addStory ? (
                                <div>
                                    <div
                                        style={{
                                            paddingTop: "10px",
                                            paddingBottom: "25px",
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "space-between",
                                            }}
                                        >
                                            <h1
                                                style={{
                                                    fontSize: "20px",
                                                    fontWeight: "600",
                                                }}
                                            >
                                                {formData.title}
                                            </h1>
                                            <div
                                                style={{
                                                    height: "fit-content",
                                                }}
                                            >
                                                <Button
                                                    disabled={loading}
                                                    variant="secondary"
                                                    onClick={showAddStoryPopup}
                                                >
                                                    Add a Highlight Story
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                    <div
                                        style={{
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "1rem",
                                        }}
                                    >
                                        <Card padding={0}>
                                            <div style={{ padding: "8px" }}>
                                                <div
                                                    className="custom-combobox"
                                                    style={{ width: "100%" }}
                                                >
                                                    <Combobox
                                                        activator={
                                                            <Combobox.TextField
                                                                prefix={
                                                                    <Icon source={SearchIcon} />
                                                                }
                                                                label="Search tags"
                                                                labelHidden
                                                                value={searchValue}
                                                                placeholder="Filter by title"
                                                                autoComplete="off"
                                                                onChange={handleSearchChange}
                                                            />
                                                        }
                                                    ></Combobox>
                                                </div>
                                            </div>
                                            <Divider />
                                            <IndexTable
                                                itemCount={
                                                    searchValue
                                                        ? filteredItems?.length
                                                        : formData.story?.length
                                                }
                                                headings={[
                                                    { title: "Title" },
                                                    { title: "Reels" },
                                                    { title: "" },
                                                ]}
                                                emptyState={<EmptyState />}
                                                selectable={false}
                                            >
                                                {(searchValue ? filteredItems : formData.story).map(
                                                    (item, index) => (
                                                        <IndexTable.Row key={index}>
                                                            <IndexTable.Cell>
                                                                {item.highlightTitle}
                                                            </IndexTable.Cell>
                                                            <IndexTable.Cell>
                                                                <span
                                                                    style={{
                                                                        textDecoration: "underline",
                                                                        textUnderlineOffset: "4px",
                                                                    }}
                                                                >
                                                                    Contains{" "}
                                                                    {item.selectedReels?.length}{" "}
                                                                    Reels
                                                                </span>
                                                            </IndexTable.Cell>
                                                            <IndexTable.Cell>
                                                                <div
                                                                    style={{
                                                                        cursor: "pointer",
                                                                        display: "flex",
                                                                        justifyContent: "end",
                                                                    }}
                                                                >
                                                                    <Popover
                                                                        active={
                                                                            activePopoverId ===
                                                                            item.id
                                                                        }
                                                                        activator={
                                                                            <div
                                                                                onClick={e => {
                                                                                    !loading &&
                                                                                        toggleActive(
                                                                                            item.id
                                                                                        )
                                                                                }}
                                                                            >
                                                                                <Icon
                                                                                    source={
                                                                                        MenuVerticalIcon
                                                                                    }
                                                                                    tone="base"
                                                                                />
                                                                            </div>
                                                                        }
                                                                        autofocusTarget="first-node"
                                                                        onClose={() =>
                                                                            setActivePopoverId(null)
                                                                        }
                                                                    >
                                                                        <ActionList
                                                                            actionRole="menuitem"
                                                                            items={[
                                                                                {
                                                                                    content: "Edit",
                                                                                    icon: EditIcon,
                                                                                    onAction: () =>
                                                                                        editStoryPopup(
                                                                                            item
                                                                                        ),
                                                                                },
                                                                                {
                                                                                    content:
                                                                                        "Delete",
                                                                                    icon: DeleteIcon,
                                                                                    onAction: () =>
                                                                                        handleDeleteStory(
                                                                                            item.id
                                                                                        ),
                                                                                },
                                                                            ]}
                                                                        />
                                                                    </Popover>
                                                                </div>
                                                            </IndexTable.Cell>
                                                        </IndexTable.Row>
                                                    )
                                                )}
                                            </IndexTable>
                                        </Card>
                                        <Card padding={0}>
                                            <Bleed marginBlockEnd="400" marginInline="100">
                                                <Box
                                                    background="bg-surface-secondary"
                                                    padding="300"
                                                >
                                                    <Text
                                                        as="h3"
                                                        variant="headingSm"
                                                        fontWeight="medium"
                                                    >
                                                        Story Preview
                                                    </Text>
                                                </Box>
                                            </Bleed>
                                            <div
                                                style={{
                                                    padding: "1rem",
                                                    display: "flex",
                                                    gap: cusStory?.storyCards?.gapBetweenStories,
                                                    overflowX: "auto",
                                                    scrollbarWidth: "thin",
                                                }}
                                            >
                                                {formData.story?.map((v, i) => (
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
                                                                width: cusStory?.storyCards
                                                                    ?.cardWidthDesktop,
                                                                height: cusStory?.storyCards
                                                                    ?.cardWidthDesktop,
                                                                marginTop: "10px",
                                                                borderRadius: "50%",
                                                                border: `${cusStory?.borderData?.size}px ${cusStory?.borderData?.borderStyle} ${cusStory?.storyCards?.highlightColor}`,
                                                            }}
                                                        >
                                                            <img
                                                                alt=""
                                                                style={{
                                                                    borderRadius: "50%",
                                                                }}
                                                                width="100%"
                                                                height="100%"
                                                                src={v.coverImage}
                                                            />
                                                        </div>
                                                        <Text>{v.highlightTitle}</Text>
                                                    </div>
                                                ))}
                                            </div>
                                        </Card>
                                    </div>
                                </div>
                            ) : (
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        height: "100%",
                                    }}
                                >
                                    <EmptyState
                                        heading="Add stories to show in this section"
                                        image={noStoryLogo}
                                    >
                                        <Button variant="primary" onClick={showAddStoryPopup}>
                                            <div
                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    columnGap: "2px",
                                                }}
                                            >
                                                <Icon source={PlusIcon} tone="base" /> Add a Story
                                            </div>
                                        </Button>
                                    </EmptyState>
                                </div>
                            )}
                        </div>
                    </Grid.Cell>
                </Grid>
                <div
                    style={{
                        display: "flex",
                        justifyContent: "end",
                        padding: "10px 16px",
                        borderTop: "1px solid #e3e3e3",
                    }}
                >
                    <Button variant="primary" onClick={handleSubmit} loading={loading}>
                        {" "}
                        {id ? "Update" : "Save"}{" "}
                    </Button>
                </div>
            </Card>
     

            {isAttachedStoryPopupOpen && (
                <AttachedStoryPopup
                    reels={reels}
                    formData={formData}
                    setFormData={setFormData}
                    selectedReels={selectedReels}
                    setSelectedReels={setSelectedReels}
                    setAddStory={setAddStory}
                    files={files}
                    fetchData={fetchData}
                    selectedItem={selectedItem}
                    setFiles={setFiles}
                    setIsAttachedStoryPopupOpen={setIsAttachedStoryPopupOpen}
                    reelPagination={reelPagination}
                    getReels={getReels}
                />
            )}
        </Page>
    )
}

export default AddStories
