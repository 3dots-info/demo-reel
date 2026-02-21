// React Imports
import React, { useState, useEffect } from "react"

// Third Party Imports
import { useLocation, useNavigate, useParams } from "react-router-dom"

// Shopify Imports
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from "@shopify/polaris-icons"
import {
    Icon,
    Text,
    Button,
    Card,
    TextField,
    Thumbnail,
    IndexTable,
    Scrollable,
    useIndexResourceState,
    Checkbox,
    EmptyState,
    Page,
    Spinner,
    Select,
    InlineGrid,
    Box,
} from "@shopify/polaris"

// Custom Component
import { handleErrorResponse } from "../../services/ApiMesaageHandling"
import { useShop } from "../../services/ShopContext"
import useApi from "../../CustComponent/Api"
import placeholderimage from "../../assets/placeholderimage.png"

const TagProduct = () => {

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
    const { id } = useParams()
    const shopName = useShop()
    const { Apicall } = useApi()
    const location = useLocation()
    const { newAction } = location.state || {}

    // State
    const [products, setProducts] = useState([]);
    const [cursorStack, setCursorStack] = useState([]);
    const [currentCursor, setCurrentCursor] = useState(null);
    const [hasNextPage, setHasNextPage] = useState(false);
    const [selectedIds, setSelectedIds] = useState([])
    const [searchQuery, setSearchQuery] = useState("")
    const [debouncedQuery, setDebouncedQuery] = useState("")
    const [loading, setLoading] = useState("");
    const [currentInteraction, setCurrentInteraction] = useState("")
    const [firstTime, setFirstTime] = useState(true);

    const filterOptions = [
		{label: 'All', value: ''},
		{label: 'Tagged product', value: 'tagged'},
	];

    const getProducts = async (cursor = null, isNext = true) => {
        setLoading("loading");
        try {
            const queryCursor = (!cursor || cursor === "null") ? "" : cursor;
            const { data, status, error } = await Apicall(
                `products/get-products?shop=${shopName}&reelId=${id}&search=${searchQuery}&cursor=${queryCursor}&filter=${currentInteraction}`,
                "GET"
            )
            if (status) {
                const responseData = data?.data || []
                setProducts(Array.isArray(responseData) ? responseData : []);
                setHasNextPage(data.pageInfo?.hasNextPage || false);
                if (firstTime) {
                    setSelectedIds(data?.currentTagProducts);
                    setFirstTime(false);
                }

                if (isNext) {
                    if (cursor) setCursorStack((prev) => [...prev, cursor]);
                } else {
                    setCursorStack((prev) => prev.slice(0, -1));
                }

                setCurrentCursor(data.pageInfo?.endCursor || null);
            } else if (error) {
                handleErrorResponse(error)
            }
        } catch (error) {
            setProducts([])
        } finally {
            setLoading("");
        }
    }

    const handleInteraction = (value) => {
		setCurrentInteraction(value)
	}

    const resetPagination = () => {
        setCursorStack([]);
        setCurrentCursor(null);
        setHasNextPage(false);
    }

    // useEffect(() => {
    //     const newSelectedIds = products
    //         .filter(product => product.isChecked)
    //         .map(product => product.id)
    //     // setSelectedIds(prevSelectedIds => [...prevSelectedIds, ...newSelectedIds]);
    //     setSelectedIds(prevSelectedIds => [...new Set([...prevSelectedIds, ...newSelectedIds])])
    // }, [products])

    useEffect(() => {
        const timer = setTimeout(() => {
            // setDebouncedQuery(searchQuery)
            resetPagination();
            getProducts("", true)
        }, 500)

        return () => clearTimeout(timer)
    }, [searchQuery, currentInteraction])

    const handleSearch = async () => {
        if (!debouncedQuery.trim()) {
            getProducts()
            return
        }

        try {
            const { data, status } = await Apicall(
                `products/search?shop=${shopName}&title=${debouncedQuery}`,
                "GET"
            )
            if (status) {
                const responseData = data?.data || []
                setProducts(Array.isArray(responseData) ? responseData : [])
            }
        } catch (error) {
            console.error("Error searching products:", error)
        }
    }

    // useEffect(() => {
    //     if (debouncedQuery !== "") {
    //         handleSearch()
    //     } else {
    //         getProducts()
    //     }
    // }, [debouncedQuery])

    const handleTagProducts = async () => {
        try {
            const { status, error } = await Apicall(
                `reels-library/set-action/?shop=${shopName}`,
                "POST",
                {
                    id: id,
                    interaction: "tagProduct",
                    productIds: selectedIds,
                }
            )

            if (status) {
                if (newAction) {
                    navigate("/reels_library")
                } else {
                    navigate(-1)
                }
            } else {
                handleErrorResponse(error)
            }
        } catch (error) {
            handleErrorResponse(error)
        }
    }

    const handleCheckboxChange = id => {
        if (selectedIds.includes(Number(id))) {
            setSelectedIds(selectedIds.filter(selectedId => Number(selectedId) !== Number(id)))
        } else {
            setSelectedIds([...selectedIds, Number(id)])
        }
    }

    const handleFormChange = value => setSearchQuery(value)

    const resourceName = { singular: "product", plural: "products" }

    const { selectedResources, allResourcesSelected, handleSelectionChange } =
        useIndexResourceState(products)

    const rowMarkup = products.map(({ id, title, imageUrl }, index) => (
        <IndexTable.Row
            id={id}
            key={id}
            selected={selectedResources.includes(id)}
            position={index}
            onClick={() => handleCheckboxChange(id)}
        >
            <IndexTable.Cell className="table-checkbox-cell">
                <div onClick={event => event.stopPropagation()}>
                    <Checkbox
                        checked={selectedIds.includes(Number(id))}
                        onChange={() => handleCheckboxChange(id)}
                    />
                </div>
            </IndexTable.Cell>
            <IndexTable.Cell>
                <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                    <div style={{ width: "50px", height: "50px" }}>
                        <Thumbnail source={imageUrl || placeholderimage} alt={title} />
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", rowGap: "4px" }}>
                        {title}
                    </div>
                </div>
            </IndexTable.Cell>
        </IndexTable.Row>
    ))

    return (
        <Page title="Tag Products to Your Video" backAction={{ onAction: () => navigate(-1) }}>
            <Card padding="0">
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        padding: "16px",
                        backgroundColor: "#F3F3F3",
                    }}
                >
                    <Text variant="headingSm" fontWeight="semibold" as="span">
                        Add Products
                    </Text>
                </div>
                <div style={{ padding: "16px" }}>
                    <Card padding={0}>
                        <Box padding={300}>
                            <InlineGrid columns={["twoThirds", "oneThird"]} gap={200}>
                                <TextField
                                    value={searchQuery}
                                    placeholder="Search products"
                                    onChange={handleFormChange}
                                    prefix={<Icon source={SearchIcon} tone="base" />}
                                    clearButton
                                    onClearButtonClick={() => handleFormChange("")}
                                    autoComplete="off"
                                />
                                <Select
                                    options={filterOptions}
                                    onChange={handleInteraction}
                                    value={currentInteraction}
                                />
                            </InlineGrid>
                        </Box>
                        {loading ? (
                            <div style={{
                                height: "450px",
                                display: "flex",
                                justifyContent: "center",
                                alignItems: "center"
                            }}>
                                <Spinner size="large" />
                            </div>
                        ) : (
                            <Scrollable shadow style={{ height: "450px" }} focusable>
                                <IndexTable
                                    resourceName={resourceName}
                                    itemCount={products.length}
                                    selectedItemsCount={
                                        allResourcesSelected ? "All" : selectedResources.length
                                    }
                                    onSelectionChange={handleSelectionChange}
                                    headings={[{ title: "" }, { title: "Products" }]}
                                    emptyState={
                                        <EmptyState
                                            heading="Manage your tagged products"
                                            image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                                        >
                                            <p>Currenlty there are not products available.</p>
                                        </EmptyState>
                                    }
                                    selectable={false}
                                >
                                    {rowMarkup}
                                </IndexTable>
                            </Scrollable>
                        )}
                    </Card>
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "center",
                            alignItems: "center",
                            width: "100%",
                            color: "red",
                            marginTop: 10,
                            gap: "10px"
                        }}
                    >
                        <Button
                            style={{ marginRight: 10 }}
                            icon={<Icon source={ChevronLeftIcon} />}
                            onClick={() => {
                                const previousCursor = cursorStack[cursorStack.length - 2] || null;
                                getProducts(previousCursor, false);
                            }}
                            disabled={cursorStack.length < 1 || loading === "loading"}
                        ></Button>
                        <Button
                            icon={<Icon source={ChevronRightIcon} />}
                            onClick={() => getProducts(currentCursor, true)}
                            disabled={!hasNextPage || loading === "loading"}
                        ></Button>
                    </div>
                </div>
                <div
                    style={{
                        display: "flex",
                        justifyContent: "end",
                        padding: "16px",
                        borderTop: "1px solid #e3e3e3",
                    }}
                >
                    <Button variant="primary" onClick={handleTagProducts}>
                        Select
                    </Button>
                </div>
            </Card>
        </Page>
    )
}

export default TagProduct
