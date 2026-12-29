## KITTI frame 000008

Source data by Andreas Geiger, Philip Lenz and Raquel Urtasun. *Are we ready for Autonomous Driving? The KITTI Vision Benchmark Suite*, CVPR 2012. [KITTI benchmark](https://www.cvlibs.net/datasets/kitti/).

The Velodyne scan, rectified left color image, camera calibration and converted 3D annotations come from [X-AnyLabeling's documented KITTI example](https://github.com/CVHub520/X-AnyLabeling/blob/main/docs/en/point_cloud.md#sample-data) and [source directory](https://github.com/CVHub520/X-AnyLabeling/tree/main/assets/pointcloud/detection/KITTI_3D_det). The sample data, converted labels and adaptations are licensed under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/).

The camera PNG and XYZI file are byte-for-byte originals with shorter names. The data script wraps the calibration and cuboids in JavaScript. The viewer adds 1.73 m to the scan and label elevations, flattens roll and pitch, and uses the supplied yaw. The simulated motion and the box edits you make are changes to the source annotations. The six cuboids are from a single instant. No speed measurement or crash was included with the source frame.
