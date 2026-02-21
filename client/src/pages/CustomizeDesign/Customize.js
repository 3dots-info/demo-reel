// React Imports
import React, { useEffect, useState } from 'react'

// Shopify Polaris
import { Button, ButtonGroup, Icon, Text, Banner, Badge, Page, BlockStack } from '@shopify/polaris'
import {
    AppsIcon,
    ArrowLeftIcon,
    CategoriesIcon,
    ContractFilledIcon,
    DesktopIcon,
    LayoutLogoBlockIcon,
    LayoutPopupIcon,
    MobileIcon,
} from "@shopify/polaris-icons"

// Third Party Imports
import { useNavigate, useParams } from 'react-router-dom'
import CustomizeStories from './CustomizeStories';
import CustomizeReelsPlaylist from './CustomizeReelsPlaylist';
import CustomizeProduct from './CustomizeProduct';
import CustomizeReelPop from './CustomizeReelPop';
import CustomizeReelDetailpage from './CustomizeReelDetailpage';
import { usePlan } from '../../services/PlanContext';

function Customize() {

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
    const navigate = useNavigate();
    const { pageName } = useParams();
    const { selectedPlans, getSelectedPlan } = usePlan()

    // State
    const [customizePage, setCustomizePage] = useState("reels_playlist");
    const [device, setDevice] = useState({ desktop: true, mobile: false })

    const handleDevice = option => {
        if (option === "desktop") {
            setDevice({ desktop: true, mobile: false })
        } else if (option === "mobile") {
            setDevice({ desktop: false, mobile: true })
        }
    }

    useEffect(() => {
        if (pageName) {
            setCustomizePage(pageName);
        }
    }, [])

    const handleCustomizePage = (option) => {
        navigate(`/customize/${option}`)
        setCustomizePage(option);
    };

    const displayPages = () => {
        switch (pageName || customizePage) {
            case "reels_playlist":
                return <CustomizeReelsPlaylist device={device} />;
            case "ProductPage":
                return <CustomizeProduct device={device} />;
            case "stories":
                return <CustomizeStories device={device} />;
            case "reelPop":
                return <CustomizeReelPop device={device} />;
            case "reel_details":
                return <CustomizeReelDetailpage device={device} />;
            default:
                return <div>Page not found</div>;
        }
    }

    return (
        <Page title="Customize Design" 
            backAction={{onAction : () => navigate("/widgets")}} 
            primaryAction={
                <ButtonGroup variant="segmented">
                    <Button
                        variant={device.desktop ? "primary" : "secondary"}
                        onClick={() => handleDevice("desktop")}
                        icon={DesktopIcon}
                    >
                        Desktop
                    </Button>
                    <Button
                        variant={device.mobile ? "primary" : "secondary"}
                        onClick={() => handleDevice("mobile")}
                        icon={MobileIcon}
                    >
                        Mobile
                    </Button>
                </ButtonGroup>
            }
        >
            <BlockStack gap={200}>
                {selectedPlans.planType === "Free Plan" && (
                    <Banner
                        title="Limit Reached"
                        tone="warning"
                        action={{content: 'Upgrade plan', onAction : () => navigate("/pricing"), variant: 'primary'}}
                        >
                        <p>The Free Plan allows only default customization settings. Upgrade to unlock full customization options.</p>
                    </Banner>
                )}
                 <div className="addReelPopup-button-wrapper">
                    <ButtonGroup fullWidth variant="segmented">
                        <Button
                            pressed={customizePage === "reels_playlist"}
                            onClick={() => handleCustomizePage("reels_playlist")}
                            icon={CategoriesIcon}
                        >
                            <span className="btn-text">Reel Playlist</span>
                        </Button>
                        <Button
                            pressed={customizePage === "ProductPage"}
                            onClick={() => handleCustomizePage("ProductPage")}
                            icon={ContractFilledIcon}
                        >
                            <span className="btn-text">Product Page Reels</span>
                        </Button>
                        <Button
                            pressed={customizePage === "reelPop"}
                            onClick={() => handleCustomizePage("reelPop")}
                            icon={LayoutPopupIcon}
                        >
                            <span className="btn-text">Reel Pops</span>
                        </Button>
                        <Button
                            pressed={customizePage === "reel_details"}
                            onClick={() => handleCustomizePage("reel_details")}
                            icon={LayoutLogoBlockIcon}
                        >
                            <span className="btn-text">Reel Details Popup</span>
                        </Button>
                        <Button
                            pressed={customizePage === "stories"}
                            onClick={() => handleCustomizePage("stories")}
                            icon={AppsIcon}
                            disabled
                        >
                            <span className="btn-text">
                                Stories {"  "}
                                <Badge tone="attention-strong" size="small" className="badge-mobile">
                                    Comming soon
                                </Badge>
                            </span>
                            <span className="btn-icon-mobile">
                                <Badge tone="attention-strong" size="small" className="badge-desktop">
                                    Comming soon
                                </Badge>
                            </span>
                        </Button>
                    </ButtonGroup>
                </div>
                {displayPages()}
            </BlockStack>
        </Page>
    )
}

export default Customize