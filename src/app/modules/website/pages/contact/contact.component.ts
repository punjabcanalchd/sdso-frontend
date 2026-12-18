import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA
} from '@angular/core';

import Map from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import Graphic from '@arcgis/core/Graphic';
import Search from '@arcgis/core/widgets/Search';
import LayerList from '@arcgis/core/widgets/LayerList';

import { environment } from '../../../../../environments/environment';

// ============================================================
// COMMON MAP DATA INTERFACE
// ============================================================

interface MapItem {
  LATITUDE: number;
  LONGITUDE: number;

  // Standard properties
  ENTITY_NAME?: string;
  ENTITY_TYPE?: string;
  ENTITY_SUBTYPE?: string;
  PARENT_ENTITY_NAME?: string;

  CAPACITY?: string | number;
  DISCHARGE?: string | number;
  INFLOW?: string | number;
  OUTFLOW?: string | number;
  WATERLEVEL?: string | number;
  READING_DATE?: string;

  // Original dam API/static data properties
  DAM_NAME?: string;
  Entity?: string;
  TYPE?: string;
  ADDRESS?: string;
}

// ============================================================
// CONTACT COMPONENT
// ============================================================

@Component({
  selector: 'app-contact',
  standalone: true,
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.scss'],
   schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class ContactComponent implements AfterViewInit, OnDestroy {

@ViewChild('mapViewNode', { static: true })
private mapViewEl!: ElementRef<HTMLDivElement>;

// @ViewChild('layerListElement')
// private layerListElement!: ElementRef;

public readonly imageBaseUrl = '/uploads/images';

  // public readonly imageBaseUrl =
  //   `${environment.baseUrl.replace(/\/+$/, '')}/uploads/images`;
  // const imageBaseUrl = '/uploads/images/markerdisty.png';

  private view?: MapView;

  // ============================================================
  // 1. STATIC DAM / HEADWORKS DATA
  // ============================================================

  private readonly damData: MapItem[] = [
    
    {
      LATITUDE: 30.7302,
      LONGITUDE: 76.7883,
      DAM_NAME: 'Punjab Irrigation Department / Water Resources HO',
      ADDRESS: 'Sector 18-B, Madhya Marg, Chandigarh – 160018',
      Entity: 'Dam / Headworks',
      TYPE: 'Unit',
      INFLOW: '-',
      OUTFLOW: '-',
      WATERLEVEL: '-',
      READING_DATE: '17-12-2026'
    },


    // {
    //   LATITUDE: 31.4112,
    //   LONGITUDE: 76.4334,
    //   DAM_NAME: 'Bhakra Dam',
    //   Entity: 'Dam / Headworks',
    //   TYPE: 'Unit',
    //   INFLOW: '-',
    //   OUTFLOW: '-',
    //   WATERLEVEL: '-',
    //   READING_DATE: '17-12-2026'
    // },

    // {
    //   LATITUDE: 30.99005969,
    //   LONGITUDE: 74.56116434,
    //   Entity: 'Dam / Headworks',
    //   TYPE: 'Unit'
    // },

    // {
    //   LATITUDE: 31.142763,
    //   LONGITUDE: 74.948138,
    //   Entity: 'Dam / Headworks',
    //   TYPE: 'Unit'
    // },

    // {
    //   LATITUDE: 32.3767,
    //   LONGITUDE: 75.6062,
    //   Entity: 'Dam / Headworks',
    //   TYPE: 'Unit'
    // },

    // {
    //   LATITUDE: 31.4029998,
    //   LONGITUDE: 76.3718596,
    //   Entity: 'Dam / Headworks',
    //   TYPE: 'Unit'
    // },

    // {
    //   LATITUDE: 31.9676,
    //   LONGITUDE: 75.9471,
    //   Entity: 'Dam / Headworks',
    //   TYPE: 'Unit'
    // },

    // {
    //   LATITUDE: 32.4437,
    //   LONGITUDE: 75.734,
    //   Entity: 'Dam / Headworks',
    //   TYPE: 'Unit'
    // },

    // {
    //   LATITUDE: 30.9858,
    //   LONGITUDE: 76.5202,
    //   Entity: 'Dam / Headworks',
    //   TYPE: 'Unit'
    // }

  ];

  // ============================================================
  // 2. CANAL DATA
  // Add your actual canal records here.
  // ============================================================

  private readonly canalData: MapItem[] = [];

  // ============================================================
  // 3. BRANCH CANAL DATA
  // ============================================================

  private readonly branchCanalData: MapItem[] = [];

  // ============================================================
  // 4. DISTRIBUTARY DATA
  // ============================================================

  private readonly distyData: MapItem[] = [];

  // ============================================================
  // 5. MINOR DATA
  // ============================================================

  private readonly minorData: MapItem[] = [];

  // ============================================================
  // 6. SUB-MINOR DATA
  // ============================================================

  private readonly subMinorData: MapItem[] = [];

  // ============================================================
  // COMMON FEATURE LAYER FIELDS
  // ============================================================

  private readonly fields = [
    {
      name: 'ObjectID',
      alias: 'Object ID',
      type: 'oid' as const
    },
    {
      name: 'ENTITY_NAME',
      alias: 'Entity Name',
      type: 'string' as const
    },
    {
      name: 'ADDRESS',
      alias: 'Address',
      type: 'string' as const
    },
    {
      name: 'ENTITY_TYPE',
      alias: 'Entity Type',
      type: 'string' as const
    },
    {
      name: 'ENTITY_SUBTYPE',
      alias: 'Entity Subtype',
      type: 'string' as const
    },
    {
      name: 'PARENT_ENTITY_NAME',
      alias: 'Parent Entity Name',
      type: 'string' as const
    },
    {
      name: 'CAPACITY',
      alias: 'Capacity',
      type: 'string' as const
    },
    {
      name: 'DISCHARGE',
      alias: 'Discharge',
      type: 'string' as const
    },
    {
      name: 'INFLOW',
      alias: 'Inflow',
      type: 'string' as const
    },
    {
      name: 'OUTFLOW',
      alias: 'Outflow',
      type: 'string' as const
    },
    {
      name: 'WATERLEVEL',
      alias: 'Water Level',
      type: 'string' as const
    },
    {
      name: 'READING_DATE',
      alias: 'Reading Date',
      type: 'string' as const
    }
  ];

  // ============================================================
  // CREATE MARKER SYMBOL
  // ============================================================

  private createMarkerSymbol(
  url: string,
  width = '45px',
  height = '45px',
  yoffset = 14
) {
  return {
    type: 'picture-marker' as const,
    url,
    width,
    height,
    yoffset
  };
}


// }
  // ============================================================
  // NORMALIZE DATA
  // Convert different data property names into common fields.
  // ============================================================

  private normalizeData(
    data: MapItem[],
    layerTitle: string
  ): Graphic[] {

    return data
      .filter(item => {

        const validCoordinates =
          Number.isFinite(item.LATITUDE) &&
          Number.isFinite(item.LONGITUDE) &&
          item.LATITUDE >= -90 &&
          item.LATITUDE <= 90 &&
          item.LONGITUDE >= -180 &&
          item.LONGITUDE <= 180;
          

        if (!validCoordinates) {
          console.warn(
            `Invalid coordinates found in ${layerTitle}:`,
            item
          );
        }

        return validCoordinates;

      })
      .map((item, index) => {

        const attributes = {
          ObjectID: index + 1,

          ENTITY_NAME:
            item.ENTITY_NAME ??
            item.DAM_NAME ??
            `${layerTitle} ${index + 1}`,

          ENTITY_TYPE:
            item.ENTITY_TYPE ??
            item.Entity ??
            layerTitle,

          ENTITY_SUBTYPE:
            item.ENTITY_SUBTYPE ??
            item.TYPE ??
            '-',

          PARENT_ENTITY_NAME:
            item.PARENT_ENTITY_NAME ??
            '-',
          ADDRESS: item.ADDRESS ?? '-',

          CAPACITY: String(item.CAPACITY ?? '-'),
          DISCHARGE: String(item.DISCHARGE ?? '-'),
          INFLOW: String(item.INFLOW ?? '-'),
          OUTFLOW: String(item.OUTFLOW ?? '-'),
          WATERLEVEL: String(item.WATERLEVEL ?? '-'),
          READING_DATE: item.READING_DATE ?? '-'
        };

        return new Graphic({
          geometry: {
            type: 'point',
            longitude: item.LONGITUDE,
            latitude: item.LATITUDE,
            spatialReference: {
              wkid: 4326
            }
          },
          attributes
        });

      });

  }

  // ============================================================
  // CREATE CLIENT-SIDE FEATURE LAYER
  // ============================================================

  private createFeatureLayer(
    title: string,
    data: MapItem[],
    markerUrl: string
  ): FeatureLayer {

    const graphics = this.normalizeData(data, title);
    console.log('Normalized graphics:', graphics.map(g => ({
      name: g.attributes?.['ENTITY_NAME'],
      address: g.attributes?.['ADDRESS']
    })));
    return new FeatureLayer({

      title,

      source: graphics,
      

      fields: this.fields.map(field => ({ ...field })),

      objectIdField: 'ObjectID',

      geometryType: 'point',

      spatialReference: {
        wkid: 4326
      },

      outFields: ['*'],
      popupEnabled: true,

      renderer: {
        type: 'simple',
        symbol: this.createMarkerSymbol(markerUrl)
      },
      
      popupTemplate: {

        title: '{ENTITY_NAME}',
        content:
          '<b>Address:</b> {ADDRESS}<br>' +
          '<b>Entity Type:</b> {ENTITY_TYPE}<br>' +
          '<b>Entity Subtype:</b> {ENTITY_SUBTYPE}<br>' +
          '<b>Parent Entity:</b> {PARENT_ENTITY_NAME}<br>' +
          '<b>Capacity (cusecs):</b> {CAPACITY}<br>' +
          '<b>Discharge (cusecs):</b> {DISCHARGE}<br>' +
          '<b>Reading Date:</b> {READING_DATE}<br>' +
          '<b>Inflow:</b> {INFLOW}<br>' +
          '<b>Outflow:</b> {OUTFLOW}<br>' +
          '<b>Water Level:</b> {WATERLEVEL}'

      }

    });

  }

  // ============================================================
  // MAP INITIALIZATION
  // ============================================================

  async ngAfterViewInit(): Promise<void> {

    try {

      // --------------------------------------------------------
      // CREATE SIX FEATURE LAYERS
      // --------------------------------------------------------

      const damLayer = this.createFeatureLayer(
        'Dams / Headworks',
        this.damData,
        `${this.imageBaseUrl}/markerdam.png`
      );

      const canalLayer = this.createFeatureLayer(
        'Canals',
        this.canalData,
        `${this.imageBaseUrl}/markercanal.png`
      );

      const branchLayer = this.createFeatureLayer(
        'Branch Canals',
        this.branchCanalData,
        `${this.imageBaseUrl}/markerbranch.png`
      );

      const distyLayer = this.createFeatureLayer(
        'Distributaries',
        this.distyData,
        `${this.imageBaseUrl}/markerdisty.png`
      );

      const minorLayer = this.createFeatureLayer(
        'Minors',
        this.minorData,
        `${this.imageBaseUrl}/markerminor.png`
      );

      const subMinorLayer = this.createFeatureLayer(
        'Sub-Minors',
        this.subMinorData,
        `${this.imageBaseUrl}/markersubminor.png`
      );

      // --------------------------------------------------------
      // CREATE MAP
      // --------------------------------------------------------

      const map = new Map({

        basemap: 'streets-vector',

        layers: [
          damLayer,
          canalLayer,
          branchLayer,
          distyLayer,
          minorLayer,
          subMinorLayer
        ]

      });

      // --------------------------------------------------------
      // CREATE 2D MAP VIEW
      // --------------------------------------------------------

      this.view = new MapView({

        container: this.mapViewEl.nativeElement,

        map,

        center: [
          75.307866,
          30.99980
        ],

        zoom: 8,

        popup: {
          dockEnabled: false
        }

      });

      // Wait until map is ready
      await this.view.when();


      await damLayer.when();

      this.view.popupEnabled = true;




// console.log('Map ready:', this.view.ready);
// console.log('Dam layer loaded:', damLayer.loaded);
// console.log('Dam layer visible:', damLayer.visible);
// console.log('Dam layer graphics:', damLayer.source?.length);
// console.log('Dam layer extent:', damLayer.fullExtent);

  console.log(
    'Dam layer view:',
    this.view?.map?.findLayerById(damLayer.id)
  );

      // --------------------------------------------------------
      // SEARCH WIDGET
      // --------------------------------------------------------

      const searchWidget = new Search({

        view: this.view,

        includeDefaultSources: true,

        sources: [

          {
            layer: damLayer,
            searchFields: ['ENTITY_NAME'],
            displayField: 'ENTITY_NAME',
            name: 'Dams / Headworks',
            placeholder: 'Search dam / headworks'
          },

          {
            layer: canalLayer,
            searchFields: ['ENTITY_NAME'],
            displayField: 'ENTITY_NAME',
            name: 'Canals',
            placeholder: 'Search canal'
          },

          {
            layer: branchLayer,
            searchFields: ['ENTITY_NAME'],
            displayField: 'ENTITY_NAME',
            name: 'Branch Canals',
            placeholder: 'Search branch canal'
          },

          {
            layer: distyLayer,
            searchFields: ['ENTITY_NAME'],
            displayField: 'ENTITY_NAME',
            name: 'Distributaries',
            placeholder: 'Search distributary'
          },

          {
            layer: minorLayer,
            searchFields: ['ENTITY_NAME'],
            displayField: 'ENTITY_NAME',
            name: 'Minors',
            placeholder: 'Search minor'
          },

          {
            layer: subMinorLayer,
            searchFields: ['ENTITY_NAME'],
            displayField: 'ENTITY_NAME',
            name: 'Sub-Minors',
            placeholder: 'Search sub-minor'
          }

        ]

      });

      this.view.ui.add(searchWidget, {
        position: 'top-right'
      });

      // --------------------------------------------------------
      // LAYER LIST WIDGET
      // --------------------------------------------------------


      const layerList = new LayerList({

        view: this.view,

        listItemCreatedFunction: (event) => {

          const item = event.item;

          item.panel = {
            content: 'legend',
            open: false
          };

        }

      });

      this.view.ui.add(layerList, {
        position: 'top-left'
      });

      // --------------------------------------------------------
      // INITIALIZATION COMPLETE
      // --------------------------------------------------------

      console.log('SDSO ArcGIS map initialized successfully.');

      console.log('Total dam records:', this.damData.length);
      console.log('Total canal records:', this.canalData.length);
      console.log('Total branch canal records:', this.branchCanalData.length);
      console.log('Total distributary records:', this.distyData.length);
      console.log('Total minor records:', this.minorData.length);
      console.log('Total sub-minor records:', this.subMinorData.length);

    } catch (error) {

      console.error(
        'ArcGIS map initialization error:',
        error
      );

      // Clean up partially initialized view
      this.view?.destroy();
      this.view = undefined;

    }

  }

  // ============================================================
  // COMPONENT CLEANUP
  // ============================================================

  ngOnDestroy(): void {

    if (this.view) {

      this.view.destroy();

      this.view = undefined;

      console.log('SDSO map destroyed.');

    }

  }

}
