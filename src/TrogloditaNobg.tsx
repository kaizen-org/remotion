import React from 'react';
import {CanvasImage, staticFile} from 'remotion';

export const TrogloditaNobg: React.FC = () => {
	return (
		<CanvasImage
			src={staticFile("troglodita/troglodita_nobg.png")}
			durationInFrames={90}
		/>
	);
};
